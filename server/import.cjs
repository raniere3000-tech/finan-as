const { Worker, parentPort, workerData } = require("node:worker_threads");
const { createHash } = require("node:crypto");
const core = require("./core.cjs");
const path = require("node:path");
const MAX_FILE = 8 * 1024 * 1024;
const allowed = /\.(csv|xlsx|xlsm?|pdf|ofx)$/i;
const fileHash = bytes => createHash("sha256").update(bytes).digest("hex");

async function parse(bytes, name) {
  if (!allowed.test(name) || !bytes.length || bytes.length > MAX_FILE) throw Error("Formato ou tamanho de arquivo inválido.");
  if (/\.ofx$/i.test(name)) return { origem: "ofx", ofx: core.parseOfx(decode(bytes)) };
  if (/\.xls[xm]?$/i.test(name)) {
    const xlsx = require("xlsx");
    const wb = xlsx.read(bytes, { type:"buffer", sheetRows:12001 });
    if (wb.SheetNames.includes("Cadastros")) throw Error("Importe a planilha de cadastros pela versão local e migre o JSON.");
    const sheet = wb.Sheets[wb.SheetNames[0]];
    if (!sheet) throw Error("Planilha vazia.");
    const range = xlsx.utils.decode_range(sheet["!ref"] || "A1");
    if (range.e.c >= 100 || range.e.r >= 12000 || (sheet["!fullref"] && xlsx.utils.decode_range(sheet["!fullref"]).e.r >= 12000)) throw Error("Planilha acima do limite de linhas ou colunas.");
    return { origem:"xlsx", colMode:true, rows:xlsx.utils.sheet_to_json(sheet,{header:1,raw:true,defval:""}) };
  }
  if (/\.pdf$/i.test(name)) {
    const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const doc = await pdf.getDocument({data:new Uint8Array(bytes), isEvalSupported:false, useSystemFonts:false, standardFontDataUrl:path.join(path.dirname(require.resolve("pdfjs-dist/package.json")),"standard_fonts")+path.sep, disableFontFace:true, stopAtErrors:true}).promise;
    try {
      if (doc.numPages > 100) throw Error("PDF acima do limite de páginas.");
      const lines = [];
      for (let i=1; i<=doc.numPages; i++) {
        const page = await doc.getPage(i);
        lines.push(...core.pdfItemsToLines((await page.getTextContent()).items));
        if (lines.length > 12000) throw Error("PDF acima do limite de linhas.");
      }
      const result = core.pdfLinesToCsv(lines);
      if (!result.count) throw Error("PDF sem lançamentos reconhecidos.");
      return { origem:"pdf", colMode:false, text:result.text };
    } finally { await doc.destroy(); }
  }
  const text = decode(bytes);
  if (text.includes("\0") || text.split("\n",12001).length > 12000) throw Error("CSV inválido ou acima do limite de linhas.");
  return { origem:"csv", colMode:false, text };
}

function decode(bytes) {
  const text = new TextDecoder().decode(bytes);
  return text.includes("�") ? new TextDecoder("windows-1252").decode(bytes) : text;
}

function inWorker(bytes, name, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(Error("Importação cancelada."));
    const w = new Worker(__filename, {workerData:{bytes,name}, resourceLimits:{maxOldGenerationSizeMb:96,maxYoungGenerationSizeMb:16}});
    function finish(error, output) {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
      w.terminate();
      if (error) reject(error); else resolve(output);
    }
    const cancel = () => finish(Error("Importação cancelada."));
    const timer = setTimeout(() => finish(Error("Tempo de leitura excedido.")), 15000);
    signal?.addEventListener("abort", cancel, {once:true});
    w.once("error", () => finish(Error("O arquivo excedeu o limite de leitura ou está inválido.")));
    w.once("exit", () => finish(Error("A leitura foi interrompida.")));
    w.once("message", result => finish(result.error ? Error(result.error) : null,result.file));
  });
}

if (parentPort) parse(workerData.bytes,workerData.name).then(
  file=>parentPort.postMessage({file}), () => parentPort.postMessage({error:"Arquivo inválido, sem lançamentos reconhecíveis ou acima do limite."})
);

function reconcile(v, source, hash, file, now) {
  const previous = v.files[source.id];
  const identical = Object.values(v.files).find(f => f.hash === hash && (f.status === "processado" || f.status === "revisão"));
  const meta = {...source, hash, time:now};
  if (identical && previous?.hash !== hash) {
    v.files[source.id] = {...meta, status:"repetido"};
    return "repetido";
  }
  const name = previous?.status === "processado" ? previous.name : source.name;
  const candidate = {...file, nome:name, manual:true, finSource:source.id};
  const existing = v.state.arquivos.find(f => f.nome === name || f.finSource === source.id);
  const check = core.snapshot({...v.state, arquivos:[candidate]},core.monthIndex(new Date())).info[0];
  if (!check?.p?.items.length) {
    v.files[source.id] = {...meta, status:"erro", error:"Nenhum lançamento reconhecido."};
    return "erro";
  }
  if (existing) {
    v.files[source.id] = {...meta, status:"revisão", candidate, previousName:existing.nome};
    return "revisão";
  }
  v.state.arquivos.push(candidate);
  v.state.atualizado = now;
  v.rev++;
  v.lastImport = now;v.state.lastStatementImport=now;
  require("./operations.cjs").learnImport(v,source,hash);
  v.files[source.id] = {...meta, status:"processado"};
  return "processado";
}

module.exports = {MAX_FILE,allowed,fileHash,inWorker,reconcile};
