const fs = require("node:fs");
const { randomBytes, createHash, timingSafeEqual } = require("node:crypto");
const scope = "https://www.googleapis.com/auth/drive.file";
const tokenEndpoint = "https://oauth2.googleapis.com/token";
const revokeEndpoint = "https://oauth2.googleapis.com/revoke";

function credentials(file) {
  if (!file) throw Error("Configure o arquivo privado de credenciais OAuth do Google.");
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || (stat.mode & 0o077) || stat.size > 32768) {
    throw Error("As credenciais OAuth precisam de um arquivo privado com permissão 600.");
  }
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const client = raw.installed || raw.web;
  if (!client || typeof client.client_id !== "string" || !client.client_id.endsWith(".apps.googleusercontent.com") || typeof client.client_secret !== "string") {
    throw Error("Arquivo de credenciais OAuth inválido.");
  }
  return client;
}

function same(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  return left.length === right.length && timingSafeEqual(left, right);
}

function createOAuth(store, origin, options = {}) {
  const file = options.file || process.env.FINAN_GOOGLE_OAUTH_CREDENTIALS;
  const request = options.request || fetch;
  const pending = new Map();
  const redirect = origin + "/oauth/callback";
  let refreshing = null;
  let generation = 0;

  async function tokenRequest(parameters) {
    const response = await request(tokenEndpoint, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      body: new URLSearchParams(parameters)
    });
    if (!response.ok) {
      await response.body?.cancel();
      const error = Error("A autorização do Google expirou, foi revogada ou não pôde ser concluída.");
      error.status = response.status;
      throw error;
    }
    const value = await response.json();
    if (typeof value.access_token !== "string" || value.access_token.length > 4096 || !Number.isFinite(value.expires_in) || value.expires_in <= 0) {
      throw Error("O Google retornou uma autorização inválida.");
    }
    if (value.scope && (value.scope.split(" ").some(item => item !== scope) || !value.scope.split(" ").includes(scope))) throw Error("O Google retornou um escopo diferente do acesso mínimo solicitado.");
    return value;
  }

  function saveTokens(value, expectedGeneration) {
    if (generation !== expectedGeneration) throw Error("A conexão foi cancelada durante a autorização.");
    store.update(v => {
      const previous = v.drive.oauth || {};
      const refreshToken = value.refresh_token || previous.refreshToken;
      if (!refreshToken) throw Error("O Google não concedeu acesso em segundo plano. Autorize novamente.");
      v.drive.oauth = {
        accessToken: value.access_token,
        refreshToken,
        expires: Date.now() + Math.min(value.expires_in, 86400) * 1000,
        scope,
        authorizedAt: previous.authorizedAt || new Date().toISOString()
      };
      v.drive.error = null;
    });
    return value.access_token;
  }

  function start() {
    const client = credentials(file);
    if (client.redirect_uris && !client.redirect_uris.includes(redirect) && !client.redirect_uris.includes("http://localhost")) {
      throw Error("Cadastre o retorno OAuth " + redirect + " nas credenciais do Google.");
    }
    const now = Date.now();
    for (const [key, item] of pending) if (item.expires < now) pending.delete(key);
    if (pending.size >= 10) throw Error("Há autorizações em andamento. Aguarde alguns minutos.");
    const state = randomBytes(32).toString("base64url");
    const verifier = randomBytes(48).toString("base64url");
    const cookie = randomBytes(32).toString("base64url");
    pending.set(state, { verifier, cookie, expires: now + 300000, generation });
    const query = new URLSearchParams({
      client_id: client.client_id,
      redirect_uri: redirect,
      response_type: "code",
      scope,
      access_type: "offline",
      prompt: "consent",
      state,
      code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      code_challenge_method: "S256"
    });
    return { url: "https://accounts.google.com/o/oauth2/v2/auth?" + query, cookie };
  }

  async function callback(query, cookie) {
    const state = query.get("state");
    const item = pending.get(state);
    if (!item || item.expires < Date.now() || !same(item.cookie, cookie) || item.generation !== generation) {
      throw Error("Autorização inválida ou expirada. Inicie a conexão novamente.");
    }
    pending.delete(state);
    if (query.has("error")) throw Error("A autorização do Google não foi concedida.");
    const code = query.get("code");
    if (!code || code.length > 4096) throw Error("Código OAuth inválido.");
    const client = credentials(file);
    const value = await tokenRequest({
      client_id: client.client_id,
      client_secret: client.client_secret,
      code,
      code_verifier: item.verifier,
      grant_type: "authorization_code",
      redirect_uri: redirect
    });
    saveTokens(value, item.generation);
  }

  async function accessToken() {
    const current = store.read().drive.oauth;
    if (!current) throw Error("Conecte sua conta do Google primeiro.");
    if (current.expires > Date.now() + 60000) return current.accessToken;
    if (!refreshing) {
      const started = generation;
      refreshing = (async () => {
        const client = credentials(file);
        try {
          const value = await tokenRequest({
            client_id: client.client_id,
            client_secret: client.client_secret,
            refresh_token: current.refreshToken,
            grant_type: "refresh_token"
          });
          return saveTokens(value, started);
        } catch (error) {
          if (generation === started && [400, 401, 403].includes(error.status)) {
            store.update(v => { delete v.drive.oauth; v.drive.enabled = false; v.drive.error = "Permissão do Google revogada ou expirada. Reconecte a conta."; });
          }
          throw error;
        }
      })().finally(() => { refreshing = null; });
    }
    return refreshing;
  }

  async function disconnect(revoke = true) {
    const saved = store.read().drive.oauth;
    generation++;
    pending.clear();
    store.update(v => { delete v.drive.oauth; v.drive.enabled = false; });
    if (!revoke || !saved) return { revoked: !saved };
    try {
      const response = await request(revokeEndpoint, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(12000),
        body: new URLSearchParams({ token: saved.refreshToken })
      });
      await response.body?.cancel();
      return { revoked: response.ok };
    } catch { return { revoked: false }; }
  }

  return { start, callback, accessToken, disconnect, configured: !!file };
}

function publicStatus(v) {
  const d = v.drive;
  return {
    enabled: d.enabled, lastRead: d.lastRead || null, failures: d.failures,
    nextRetry: d.nextRetry, error: d.error || null, folder: d.folder || null,
    authorized: !!d.oauth, scope: d.oauth?.scope || null
  };
}
module.exports = { createOAuth, credentials, publicStatus, scope };
