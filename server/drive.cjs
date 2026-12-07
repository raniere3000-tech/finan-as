const fs = require("node:fs/promises");
const path = require("node:path");
const { createSign, createHash } = require("node:crypto");
const { MAX_FILE, allowed, fileHash, inWorker, reconcile } = require("./import.cjs");

const folderId = process.env.FINAN_DRIVE_FOLDER || "";
const localFolder = process.env.FINAN_SYNC_DIR || "";
const serviceFile = process.env.FINAN_DRIVE_CREDENTIALS || "";
let oauth = null;
const authorizations=new WeakMap();
function configure(authorization,store) { if(store)authorizations.set(store,authorization);else oauth = authorization; }
function oauthFor(store){return authorizations.get(store)||(store.profileId&&store.profileId!=="owner"?null:oauth);}
function providerFor(store) {
  if (store.read().drive.oauth && oauthFor(store)) return "google OAuth";
  if(store.profileId&&store.profileId!=="owner")return null;
  return serviceFile && /^[\w-]{8,140}$/.test(folderId) ? "google" : localFolder ? "pasta sincronizada" : null;
}
const driveHost = "https://www.googleapis.com/drive/v3";
const tokenHost = "https://oauth2.googleapis.com/token";
let token;

function id(prefix, key) {
  return prefix + ":" + createHash("sha256").update(key).digest("hex");
}

async function request(url, options = {}, signal) {
  const result = await fetch(url, {...options, redirect:"error", signal:signal ? AbortSignal.any([signal,AbortSignal.timeout(18000)]) : AbortSignal.timeout(18000)});
  if (!result.ok) {
    const error = Error(result.status === 401 || result.status === 403 ? "Acesso ao Drive revogado, expirado ou sem permissão." : "Drive indisponível (HTTP " + result.status + ").");
    error.status = result.status;
    const retry = result.headers.get("retry-after");
    error.retry = retry ? Math.min(3600000,Math.max(0,/^\d+$/.test(retry)?+retry*1000:Date.parse(retry)-Date.now()) || 0) : 0;
    await result.body?.cancel();
    throw error;
  }
  return result;
}

async function accessToken(signal) {
  if (token && token.expires > Date.now()+60000) return token.value;
  const stat = await fs.lstat(serviceFile);
  if (!stat.isFile() || (stat.mode & 0o077) || stat.size > 16384) throw Error("Proteja o arquivo de credenciais do Drive (chmod 600).");
  const account = JSON.parse(await fs.readFile(serviceFile,"utf8"));
  if (account.type !== "service_account" || !/^[^\s]+@[^\s]+\.iam\.gserviceaccount\.com$/.test(account.client_email)) throw Error("Use uma conta de serviço dedicada ao Finan-as.");
  const jwt = obj => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const now = Math.floor(Date.now()/1000);
  const base = jwt({alg:"RS256",typ:"JWT"}) + "." + jwt({iss:account.client_email,scope:"https://www.googleapis.com/auth/drive.readonly",aud:tokenHost,iat:now,exp:now+600});
  const assertion = base + "." + createSign("RSA-SHA256").update(base).sign(account.private_key).toString("base64url");
  const res = await request(tokenHost,{method:"POST",body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})},signal);
  const out = await res.json();
  if (!out.access_token || !out.expires_in) throw Error("Resposta de autorização inválida.");
  token = {value:out.access_token,expires:Date.now()+out.expires_in*1000};
  return token.value;
}

async function* sourceFiles(signal, store) {
  const provider = providerFor(store);
  if (provider === "google" || provider === "google OAuth") {
    const selectedFolder = provider === "google OAuth" ? store.read().drive.folder : folderId;
    if (!selectedFolder || !/^[\w-]{8,140}$/.test(selectedFolder)) throw Error("Selecione uma pasta acessível ao aplicativo.");
    const headers = {Authorization:"Bearer "+(provider === "google OAuth" ? await oauthFor(store).accessToken() : await accessToken(signal))};
    const folder = await request(driveHost+"/files/"+selectedFolder+"?fields=id,mimeType,trashed", {headers}, signal).then(r=>r.json());
    if (folder.trashed || folder.mimeType !== "application/vnd.google-apps.folder") throw Error("A pasta do Drive está indisponível.");
    let page;
    do {
      const q = new URLSearchParams({q:"'"+selectedFolder+"' in parents and trashed = false",fields:"nextPageToken,files(id,name,version,size,md5Checksum,mimeType)",pageSize:"100", ...(page?{pageToken:page}:{})});
      const data = await request(driveHost+"/files?"+q,{headers},signal).then(r=>r.json());
      for (const f of require('./journey.cjs').rankImports(store.read(),data.files||[])) {
        if (!allowed.test(f.name) || !f.size) continue;
        yield {id:id("google",f.id), name:f.name.slice(0,240), rev:String(f.version), scope:"google", bytes:async()=>{
          if (+f.size > MAX_FILE) throw Error("Arquivo acima do limite.");
          if (!/^[\w-]+$/.test(f.id)) throw Error("Identificador do Drive inválido.");
          const res = await request(driveHost+"/files/"+f.id+"?alt=media",{headers},signal);
          const chunks = [];
          let length = 0;
          for await (const chunk of res.body) {
            length += chunk.length;
            if (length > MAX_FILE) throw Error("Arquivo acima do limite.");
            chunks.push(chunk);
          }
          const bytes = Buffer.concat(chunks);
          if (bytes.length !== +f.size || (f.md5Checksum && createHash("md5").update(bytes).digest("hex") !== f.md5Checksum)) throw Error("Arquivo mudou durante a leitura.");
          return bytes;
        }};
      }
      page = data.nextPageToken;
    } while (page && !signal?.aborted);
  } else if (provider) {
    const entries=await fs.readdir(localFolder,{withFileTypes:true});
    for (const entry of require('./journey.cjs').rankImports(store.read(),entries)) {
      if (signal?.aborted) break;
      if (!entry.isFile() || !allowed.test(entry.name)) continue;
      const file = path.join(localFolder,entry.name);
      const stat = await fs.lstat(file);
      const rev = [stat.size,stat.mtimeMs,stat.ctimeMs].join(":");
      yield {id:id("local",entry.name), name:entry.name, rev, scope:"pasta sincronizada", bytes:async()=>{
        if (stat.size > MAX_FILE) throw Error("Arquivo acima do limite.");
        const flags = require("node:fs").constants;
        const handle = await fs.open(file,flags.O_RDONLY|flags.O_NOFOLLOW|flags.O_NONBLOCK);
        try {
          const current = await handle.stat();
          if (!current.isFile() || current.ino !== stat.ino || current.size !== stat.size || current.mtimeMs !== stat.mtimeMs) throw Error("Arquivo ainda em sincronização.");
          const bytes = Buffer.alloc(stat.size+1);
          const {bytesRead} = await handle.read(bytes,0,bytes.length,0);
          if (bytesRead !== stat.size || (await handle.stat()).mtimeMs !== stat.mtimeMs) throw Error("Arquivo ainda em sincronização.");
          return bytes.subarray(0,bytesRead);
        } finally { await handle.close(); }
      }};
    }
  }
}

// Sem pasta/Drive: o agente confere os arquivos que vieram do aparelho (enviados pelo app) em vez de dar erro.
function importSummary(store) {
  const v = store.read(), core = require("./core.cjs");
  const arquivos = v.state?.arquivos || [];
  if (!arquivos.length) return { Situação: "Nenhum arquivo no servidor ainda. Importe as faturas e extratos no app; ao executar os agentes, os dados deste aparelho são enviados ao servidor.", Arquivos: 0 };
  const snap = core.snapshot(v.state, core.monthIndex(new Date()));
  const MES = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"], fm = d => MES[d.getMonth()] + "/" + d.getFullYear();
  const porArquivo = snap.info.map(info => {
    const its = info.p?.items || [];
    if (info.erro) return { Arquivo: info.nome, Situação: "erro: " + info.erro };
    const ds = its.map(i => +i.date).filter(Boolean);
    const tipo = its.some(i => i.kind === "extrato") ? "extrato da conta" : its.length ? "fatura do cartão" : "sem lançamentos";
    return { Arquivo: info.nome, Banco: its[0]?.bank || "não identificado", Tipo: tipo, Lançamentos: its.length, Período: ds.length ? fm(new Date(Math.min(...ds))) + " a " + fm(new Date(Math.max(...ds))) : "sem datas" };
  });
  const meses = [...new Set(snap.rawItems.filter(i => !i.ign).map(i => i.m))].sort((a, b) => a - b).map(m => MES[m % 12] + "/" + Math.floor(m / 12));
  return { Fonte: "Arquivos enviados pelo app (sem pasta sincronizada configurada)", Arquivos: arquivos.length, "Meses com lançamentos": meses.join(", ") || "nenhum", "Por arquivo": porArquivo };
}

async function sync(store, signal) {
  const pluggy = require("./pluggy.cjs");
  if (pluggy.configured(store)) { const r = await pluggy.sync(store, signal); if (!providerFor(store) || !store.read().drive.enabled) return { ...r, Resumo: importSummary(store) }; }
  if (!providerFor(store)) return importSummary(store);
  if (!store.read().drive.enabled) return importSummary(store);
  const counts = {processado:0,repetido:0,revisão:0,erro:0};
  let handled = 0;
  try {
    for await (const {bytes,...origin} of sourceFiles(signal, store)) {
      if (signal.aborted) throw Error("Sincronização cancelada.");
      const current = store.read();
      if (!current.drive.enabled) throw Error("Sincronização desligada.");
      const old = current.files[origin.id];
      if ((old?.rev === origin.rev && old.status !== "erro") || (old?.rev === origin.rev && (old.attempts >= 3 || old.retryAt > Date.now()))) continue;
      if (++handled > 20) break;
      try {
        const content = await bytes();
        const hash = fileHash(content);
        const duplicate = Object.values(current.files).find(f=>f.hash===hash && ["processado","revisão"].includes(f.status));
        if (duplicate) {
          store.update(v=>{ v.files[origin.id] = duplicate.id===origin.id ? {...duplicate,rev:origin.rev} : {...origin,hash,status:"repetido",time:new Date().toISOString()}; });
          counts.repetido++;
          continue;
        }
        let file = await inWorker(content,origin.name,signal);
        const mapping=(store.read().importMappings||[]).find(m=>origin.name.startsWith(m.prefix));
        if(mapping)file=require("./import-mapping.cjs").apply(file,mapping);
        if (signal.aborted || !store.read().drive.enabled) throw Error("Sincronização cancelada.");
        const result = store.update(v=>reconcile(v,origin,hash,file,new Date().toISOString()));
        counts[result]++;
      } catch (error) {
        if (signal.aborted || error.status) throw error;
        counts.erro++;
        const attempts = (old?.rev === origin.rev ? old.attempts || 0 : 0) + 1;
        store.update(v=>{ v.files[origin.id] = {...origin,status:"erro",attempts,retryAt:Date.now()+60000*2**attempts,error:"Leitura falhou ou o arquivo excedeu o limite.",time:new Date().toISOString()}; });
      }
    }
    if (signal.aborted) throw Error("Sincronização cancelada.");
    store.update(v=>Object.assign(v.drive,{lastRead:new Date().toISOString(),failures:0,nextRetry:0,error:null}));
    return counts;
  } catch (error) {
    if (!signal.aborted) store.update(v=>{
      v.drive.failures++;
      v.drive.error = error.status || /Acesso|credenciais|indisponível/.test(error.message) ? error.message : "Falha ao ler a pasta configurada.";
      v.drive.nextRetry = Date.now()+Math.max(error.retry||0,Math.min(3600000,60000 * 2**Math.min(6,v.drive.failures)));
    });
    if ([401,403].includes(error.status)) token = null;
    throw Error(signal.aborted?"Sincronização cancelada.":store.read().drive.error);
  }
}

function disconnect() { token = null; }
async function selectFolder(store, value) {
  if (typeof value !== "string" || !/^[\w-]{8,140}$/.test(value)) throw Error("Informe o identificador da pasta do Drive.");
  if (!oauthFor(store)) throw Error("OAuth indisponível.");
  const headers = { Authorization: "Bearer " + await oauthFor(store).accessToken() };
  const response = await request(driveHost + "/files/" + value + "?fields=id,name,mimeType,trashed", {headers});
  const folder = await response.json();
  if (folder.trashed || folder.mimeType !== "application/vnd.google-apps.folder") throw Error("O identificador precisa apontar para uma pasta.");
  store.update(v => { v.drive.folder = value; v.drive.enabled = false; v.drive.error = null; });
  return { id: value, name: String(folder.name || "").slice(0,200), warning: "O acesso à pasta não comprova acesso a todos os arquivos. Confira a lista e utilize uma pasta sincronizada quando necessário." };
}
module.exports = {providerFor,configure,sync,disconnect,selectFolder};
