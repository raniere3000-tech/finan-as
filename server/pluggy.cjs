// Open Finance pelo Meu Pluggy (plano pessoal gratuito: até 5 bancos do mesmo CPF, atualização a cada 24 h).
// A chave (Client ID/Secret) fica só no celular, em ~/.finan-as/pluggy.json (permissão 600), criada por scripts/pluggy.sh.
// Cada conta vira um "arquivo" virtual no cofre (origem "pluggy"), no mesmo formato que o app já lê:
//   conta corrente -> extrato (Data;Descrição;Identificador;Valor;Saldo)
//   cartão         -> uma fatura por vencimento (nome com a data do vencimento, que define o mês)
const fs = require("node:fs");
const path = require("node:path");
const { home } = require("./store.cjs");

const BASE = process.env.FINAN_PLUGGY_URL || "https://api.pluggy.ai";
const CONFIG = path.join(home, "pluggy.json");
const MESES_HISTORICO = 12;

function config() {
  try {
    const c = JSON.parse(fs.readFileSync(CONFIG, "utf8"));
    if (typeof c.clientId !== "string" || typeof c.clientSecret !== "string" || !Array.isArray(c.items) || !c.items.length) return null;
    return { clientId: c.clientId.trim(), clientSecret: c.clientSecret.trim(), items: c.items.map(String).map(s => s.trim()).filter(s => /^[\w-]{8,80}$/.test(s)).slice(0, 10) };
  } catch { return null; }
}
const configured = store => !(store && store.profileId && store.profileId !== "owner") && !!config();

async function call(url, options, signal) {
  const r = await fetch(url, { ...options, redirect: "error", signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(30000)]) : AbortSignal.timeout(30000) });
  if (!r.ok) {
    await r.body?.cancel();
    throw Error(r.status === 401 || r.status === 403 ? "Meu Pluggy recusou a chave. Confira o Client ID e o Client Secret (rode scripts/pluggy.sh de novo)." : "Meu Pluggy indisponível (HTTP " + r.status + ").");
  }
  return r.json();
}
async function apiKey(c, signal) {
  const r = await call(BASE + "/auth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ clientId: c.clientId, clientSecret: c.clientSecret }) }, signal);
  if (!r.apiKey) throw Error("Meu Pluggy não devolveu a chave de acesso.");
  return r.apiKey;
}
async function all(key, url, signal) {
  const out = []; let next = url;
  for (let i = 0; next && i < 40; i++) {
    const r = await call(next, { headers: { "X-API-KEY": key } }, signal);
    out.push(...(r.results || []));
    if (r.next) next = BASE + "/v2/transactions?" + String(r.next).replace(/^\?/, "");
    else if (r.totalPages && r.page < r.totalPages) next = url + (url.includes("?") ? "&" : "?") + "page=" + (r.page + 1);
    else next = null;
  }
  return out;
}

const dmy = iso => { const d = String(iso || "").slice(0, 10).split("-"); return d.length === 3 ? d[2] + "/" + d[1] + "/" + d[0] : ""; };
const brl = n => (Math.round(n * 100) / 100).toFixed(2).replace(".", ",");
const limpa = s => String(s ?? "").replace(/[;\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);
const fim4 = s => (String(s || "").replace(/\D/g, "").match(/(\d{4})$/) || [])[1] || "";

// transforma o que veio da API em arquivos que o leitor do app entende
function toFiles(bancos) {
  const files = [];
  for (const { banco, account, txs, bills } of bancos) {
    const num = fim4(account.number);
    if (account.type === "CREDIT") {
      const venc = Object.fromEntries((bills || []).map(b => [b.id, String(b.dueDate || "").slice(0, 10)]));
      const grupos = {};
      for (const t of txs) {
        const m = t.creditCardMetadata || {}, due = (m.billId && venc[m.billId]) || "";
        (grupos[due] = grupos[due] || []).push(t);
      }
      for (const [due, lista] of Object.entries(grupos)) {
        const linhas = lista.map(t => {
          const m = t.creditCardMetadata || {}, N = +m.totalInstallments || 1, n = +m.installmentNumber || 1;
          return [dmy(m.purchaseDate || t.date), limpa(t.description), N > 1 ? n + " de " + N : "", brl(+t.amount || 0), fim4(m.cardNumber) || num, banco].join(";");
        });
        files.push({ nome: "Pluggy - " + banco + " cartão " + (num || account.id.slice(0, 6)) + " " + (due || "aberta") + ".csv", text: "Data;Descrição;Parcela;Valor;Final do cartão;Banco\n" + linhas.join("\n") });
      }
    } else {
      const linhas = txs.filter(t => t.status !== "PENDING").map(t => {
        const v = Math.abs(+t.amount || 0) * (t.type === "CREDIT" ? 1 : -1);
        return [dmy(t.date), limpa(t.description), limpa(t.id), brl(v), t.balance == null ? "" : brl(+t.balance)].join(";");
      });
      files.push({ nome: "Pluggy - " + banco + " conta " + (num || account.id.slice(0, 6)) + ".csv", text: "Data;Descrição;Identificador;Valor;Saldo\n" + linhas.join("\n") });
    }
  }
  return files;
}

async function fetchAll(c, signal) {
  const key = await apiKey(c, signal), h = { headers: { "X-API-KEY": key } };
  const desde = new Date(); desde.setMonth(desde.getMonth() - MESES_HISTORICO); const from = desde.toISOString().slice(0, 10);
  const bancos = [], problemas = [];
  for (const itemId of c.items) {
    try {
      const item = await call(BASE + "/items/" + encodeURIComponent(itemId), h, signal).catch(() => ({}));
      const banco = limpa(item.connector?.name || "Banco").replace(/^MeuPluggy\s*-?\s*/i, "") || "Banco";
      if (item.status && /LOGIN_ERROR|OUTDATED|WAITING_USER/i.test(item.status)) problemas.push(banco + ": a conexão pede nova autorização no Meu Pluggy");
      const accounts = (await call(BASE + "/accounts?itemId=" + encodeURIComponent(itemId), h, signal)).results || [];
      for (const account of accounts) {
        const txs = await all(key, BASE + "/v2/transactions?accountId=" + encodeURIComponent(account.id) + "&dateFrom=" + from, signal);
        const bills = account.type === "CREDIT" ? ((await call(BASE + "/bills?accountId=" + encodeURIComponent(account.id), h, signal).catch(() => ({}))).results || []) : [];
        bancos.push({ banco, account, txs, bills });
      }
    } catch (e) { if (signal?.aborted) throw e; problemas.push("conexão " + itemId.slice(0, 8) + "…: " + e.message); }
  }
  return { bancos, problemas };
}

async function sync(store, signal) {
  const c = config(); if (!c) throw Error("Meu Pluggy não configurado. Rode scripts/pluggy.sh no Termux.");
  store.update(v => { v.drive.pluggyTry = new Date().toISOString(); });
  const { bancos, problemas } = await fetchAll(c, signal);
  const files = toFiles(bancos), agora = new Date().toISOString();
  if (!files.length && problemas.length) { store.update(v => { v.drive.pluggyError = problemas.join(" · ").slice(0, 500); }); throw Error(problemas.join(" · ")); }
  store.update(v => {
    const outros = (v.state.arquivos || []).filter(f => f.origem !== "pluggy");
    v.state.arquivos = outros.concat(files.map(f => ({ nome: f.nome, origem: "pluggy", colMode: false, text: f.text, mod: Date.now(), size: f.text.length })));
    v.state.lastStatementImport = agora; v.lastImport = agora;
    Object.assign(v.drive, { pluggyLastRead: agora, pluggyError: problemas.length ? problemas.join(" · ").slice(0, 500) : null });
  });
  return { Fonte: "Open Finance (Meu Pluggy)", Bancos: [...new Set(bancos.map(b => b.banco))].join(", ") || "nenhum", Contas: bancos.length, "Arquivos atualizados": files.length,
    Lançamentos: bancos.reduce((s, b) => s + b.txs.length, 0), Avisos: problemas.length ? problemas : "nenhum" };
}
// a cada 6 horas (o Meu Pluggy atualiza os dados uma vez por dia)
function due(v) { const t = k => Date.parse(v.drive?.[k] || "1970-01-01"); return Date.now() - t("pluggyLastRead") > 6 * 3600000 && Date.now() - t("pluggyTry") > 3600000; }

module.exports = { configured, sync, due, toFiles, CONFIG };
