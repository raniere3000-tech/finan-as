// Open Finance (Meu Pluggy): API simulada, sem internet e sem dados reais.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pluggy-"));
process.env.FINAN_HOME = tmp;
process.env.FINAN_PLUGGY_URL = "https://pluggy.teste";
const pluggy = require("../server/pluggy.cjs");
const { initial } = require("../server/engine.cjs");
const core = require("../server/core.cjs");

function fixture() {
  let value = initial(); value.state = core.blank();
  value.state.arquivos.push({ nome: "minha-fatura.csv", origem: "csv", text: "date,title,amount\n2026-10-01,Padaria,10.00\n" });
  return { read: () => structuredClone(value), update(fn) { const next = structuredClone(value), r = fn(next); value = next; return r; } };
}
const respostas = {
  "/auth": { apiKey: "k" },
  "/items/item-nubank-1": { connector: { name: "Nubank" }, status: "UPDATED" },
  "/accounts?itemId=item-nubank-1": { results: [{ id: "acc-conta", type: "BANK", number: "0001/123456-7" }, { id: "acc-cartao", type: "CREDIT", number: "5555" }] },
  "/v2/transactions?accountId=acc-conta": { results: [
    { id: "t1", date: "2026-10-03T12:00:00.000Z", description: "Pix enviado Padaria Teste", amount: -25.5, type: "DEBIT", status: "POSTED", balance: 100 },
    { id: "t2", date: "2026-10-05T12:00:00.000Z", description: "Salário", amount: 3000, type: "CREDIT", status: "POSTED" },
    { id: "t3", date: "2026-10-18T12:00:00.000Z", description: "Pagamento de fatura", amount: -129.9, type: "DEBIT", status: "POSTED" }], next: null },
  "/v2/transactions?accountId=acc-cartao": { results: [
    { id: "c1", date: "2026-09-20T12:00:00.000Z", description: "Mercado Exemplo", amount: 60, type: "DEBIT", status: "POSTED", creditCardMetadata: { billId: "b-out" } },
    { id: "c2", date: "2026-09-25T12:00:00.000Z", description: "Loja Parcelada", amount: 69.9, type: "DEBIT", status: "POSTED", creditCardMetadata: { billId: "b-out", installmentNumber: 2, totalInstallments: 3, purchaseDate: "2026-08-25" } },
    { id: "c3", date: "2026-10-28T12:00:00.000Z", description: "Farmácia", amount: 40, type: "DEBIT", status: "PENDING" }], next: null },
  "/bills?accountId=acc-cartao": { results: [{ id: "b-out", dueDate: "2026-10-18", totalAmount: 129.9 }] }
};

test("Meu Pluggy vira extrato e faturas no cofre, cruzando com o pagamento", async () => {
  fs.writeFileSync(path.join(tmp, "pluggy.json"), JSON.stringify({ clientId: "id", clientSecret: "segredo", items: ["item-nubank-1"] }), { mode: 0o600 });
  const original = global.fetch; const chamadas = [];
  global.fetch = async (url, options = {}) => {
    const u = String(url).replace("https://pluggy.teste", "").replace(/&dateFrom=[\d-]+/, "");
    chamadas.push(u);
    if (u !== "/auth") assert.equal(options.headers?.["X-API-KEY"], "k");
    const body = respostas[u]; if (!body) return new Response("{}", { status: 404 });
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const store = fixture();
    assert.equal(pluggy.configured(store), true);
    const r = await pluggy.sync(store, new AbortController().signal);
    assert.equal(r.Bancos, "Nubank"); assert.equal(r.Contas, 2);
    const v = store.read();
    assert.ok(v.state.arquivos.some(f => f.nome === "minha-fatura.csv"), "arquivos importados à mão continuam");
    const nomes = v.state.arquivos.filter(f => f.origem === "pluggy").map(f => f.nome).sort();
    assert.deepEqual(nomes, ["Pluggy - Nubank cartão 5555 2026-10-18.csv", "Pluggy - Nubank cartão 5555 aberta.csv", "Pluggy - Nubank conta 4567.csv"]);
    const snap = core.snapshot({ ...v.state, arquivos: v.state.arquivos.filter(f => f.origem === "pluggy") }, 24321);
    const conta = snap.rawItems.filter(i => i.kind === "extrato");
    assert.equal(conta.length, 3); assert.ok(conta.every(i => i.bank === "Nubank"));
    assert.equal(conta.find(i => /Padaria/.test(i.desc)).tipo, "Saída");
    assert.ok(conta.find(i => /fatura/.test(i.desc)).ign, "pagamento da fatura não conta duas vezes");
    const fatura = snap.rawItems.filter(i => i.kind === "cartao" && /2026-10-18/.test(i.file));
    assert.equal(fatura.length, 2); assert.ok(fatura.every(i => i.cardKey === "Nubank|5555" && i.m === 2026 * 12 + 9));
    const parcelada = fatura.find(i => /Parcelada/.test(i.desc)); assert.equal(parcelada.n, 2); assert.equal(parcelada.N, 3);
    // segunda leitura troca os arquivos do Pluggy, sem duplicar
    await pluggy.sync(store, new AbortController().signal);
    assert.equal(store.read().state.arquivos.filter(f => f.origem === "pluggy").length, 3);
    assert.ok(store.read().drive.pluggyLastRead);
    assert.equal(pluggy.due(store.read()), false);
  } finally { global.fetch = original; }
});

test("sem chave guardada o Meu Pluggy fica desligado", () => {
  fs.rmSync(path.join(tmp, "pluggy.json"), { force: true });
  assert.equal(pluggy.configured(fixture()), false);
});
