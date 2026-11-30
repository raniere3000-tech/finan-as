const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { randomBytes, createCipheriv, createDecipheriv } = require("node:crypto");

const home = process.env.FINAN_HOME || path.join(require("node:os").homedir(), ".finan-as");
const dbPath = path.join(home, "finan.sqlite");
const keyPath = path.join(home, "vault.key");
const authPath = path.join(home, "access.key");
const aad = Buffer.from("Finan-as 3.0/vault");
const MAX_STATE = 24 * 1024 * 1024;

function setup() {
  fs.mkdirSync(home, { recursive: true, mode: 0o700 });
  fs.chmodSync(home, 0o700);
  if (fs.existsSync(dbPath) && !fs.existsSync(keyPath)) throw Error("Chave do banco ausente.");
  for (const file of [keyPath, authPath]) {
    if (!fs.existsSync(file)) fs.writeFileSync(file, randomBytes(32).toString("hex") + "\n", { mode: 0o600, flag: "wx" });
  }
}

function secret(file) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || (stat.mode & 0o077)) throw Error("Proteja as permissões das chaves.");
  const value = fs.readFileSync(file, "utf8").trim();
  if (!/^[a-f0-9]{64}$/.test(value)) throw Error("Chave inválida.");
  return value;
}

function openStore(initial, {profileId="owner",restoreValidator=null,databasePath=dbPath,readOnly=false} = {}) {
  if(!/^(owner|identity|family|u_[a-f0-9]{32})$/.test(profileId))throw Error("Perfil de cofre inválido.");
  const contextAAD=profileId==="owner"?aad:Buffer.from("Finan-as 5.0/profile/"+profileId);
  const key = Buffer.from(secret(keyPath), "hex");
  const db = new DatabaseSync(databasePath, { timeout: 2000, readOnly });
  if(!readOnly)fs.chmodSync(databasePath, 0o600);
  if(!readOnly)db.exec("PRAGMA journal_mode=DELETE; PRAGMA temp_store=MEMORY; CREATE TABLE IF NOT EXISTS vault (id INTEGER PRIMARY KEY CHECK(id=1), payload BLOB NOT NULL)");
  if(!readOnly)db.exec("CREATE TABLE IF NOT EXISTS profile_vault (profile TEXT PRIMARY KEY, payload BLOB NOT NULL)");
  const get = profileId==="owner"?db.prepare("SELECT payload FROM vault WHERE id=1"):{get:()=>db.prepare("SELECT payload FROM profile_vault WHERE profile=?").get(profileId)};
  const put = profileId==="owner"?db.prepare("INSERT INTO vault VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload"):{run:payload=>db.prepare("INSERT INTO profile_vault VALUES (?, ?) ON CONFLICT(profile) DO UPDATE SET payload=excluded.payload").run(profileId,payload)};

  function seal(value) {
    const text = JSON.stringify(value);
    if (Buffer.byteLength(text) > MAX_STATE) throw Error("O cofre atingiu o limite de armazenamento.");
    const nonce = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, nonce).setAAD(contextAAD);
    const bytes = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
    return Buffer.concat([nonce, cipher.getAuthTag(), bytes]);
  }
  function unseal(payload) {
    const bytes = Buffer.from(payload);
    const d = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12)).setAAD(contextAAD);
    d.setAuthTag(bytes.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(bytes.subarray(28)), d.final()]));
  }

  function read() {
    const row = get.get();
    return row ? unseal(row.payload) : initial();
  }

  function update(fn) {
    if(readOnly)throw Error("Cofre aberto somente para conferência.");
    db.exec("BEGIN IMMEDIATE");
    try {
      const value = read();
      const result = fn(value);
      if(value.state?.journey?.world?.enabled){
        const previousProgress=JSON.parse(JSON.stringify(value.state.journey.world.progress||null));
        try{require('./capi-world.cjs').observe(value);}
        catch{if(previousProgress)value.state.journey.world.progress=previousProgress;else delete value.state.journey.world.progress;value.worldProgressWarning='A ação financeira foi salva. O progresso do mundo precisa de conferência.';}
      }
      put.run(seal(value));
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  read(); // Verifica a chave antes de disponibilizar o serviço.
  return {
    profileId, read, update,
    backup: () => Buffer.from(get.get()?.payload || seal(initial())),
    restore(bytes,beforeReplace=()=>{}) {
      if(readOnly)throw Error("Cofre aberto somente para conferência.");
      if (bytes.length > MAX_STATE + 28) throw Error("Backup excede o limite.");
      const value = unseal(bytes);
      if(restoreValidator){restoreValidator(value);beforeReplace();put.run(seal(value));return;}
      if (value.schema !== 1 || !value.state || !Array.isArray(value.jobs)) throw Error("Backup incompatível.");
      require("./operations.cjs").validateState(value.state);
      const current=read();
      value.rev = Math.max(current.rev || 0, value.rev || 0) + 1;
      value.drive={...(value.drive||{}),enabled:false};
      value.ai={...(value.ai||{}),enabled:false,generation:Date.now()};
      for(const job of value.jobs)if(["fila","executando"].includes(job.status)){job.status="cancelado";job.error="Tarefa interrompida pela restauração. Execute novamente.";}
      beforeReplace();
      put.run(seal(value));
    },
    close: () => db.close()
  };
}

module.exports = { home, dbPath, keyPath, authPath, secret, setup, openStore, MAX_STATE };
