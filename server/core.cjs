const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const src = name => fs.readFileSync(path.join(root, "src", name), "utf8");
const tpl = src("template.html");
const base = tpl.split("/*CORE-START*/")[1].split("/*CORE-END*/")[0];
const defaults = JSON.parse(fs.readFileSync(path.join(root, "data/defaults.json"), "utf8"));
const app = src("app.js");
const snippet = (start, end) => app.slice(app.indexOf(start), app.indexOf(end));
const context = vm.createContext({ localStorage: { getItem: () => null }, TextDecoder });
const code = [
  base.replace("__EMB__", JSON.stringify(defaults)),
  src("pdf-lines.js").split("/*PDF-START*/")[1].split("/*PDF-END*/")[0],
  src("companies.js"),
  src("ofx.js"),
  src("allocations.js"),
  src("sharing.js"),
  'const isoD=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");',
  snippet("const blank=", "// dados de exemplo"),
  snippet("function descM", "// ---------------- render"),
  snippet("let diagOn=", "function dgNome"),
  snippet("function orc()", "function rOrc"),
  snippet("function invs()", "function ivChart"),
  snippet("const GRP=", "let selGrp=null"),
  'globalThis.core = { blank, parseValue, parseRows, linesToRows, parseOfx, pdfItemsToLines, pdfLinesToCsv, merchant, monthIndex, isoD, snapshot(s, m) { state=JSON.parse(JSON.stringify(s)); applyCfg(); build(); return {items:ITEMS, rawItems:RAW_ITEMS, accounts:CONTAS, configuration:{cats:cfg.cats,subs:cfg.subs}, info:INFO, budget:calcMetas(m), limits:obGasto(m), economy:diagCalc(m), investments:ivTotal(m), contributions:ivAportes(m), holdings:invs().map(iv=>({name:iv.nome,type:iv.tipo,institution:iv.inst||null,goal:iv.meta,maturity:iv.maturity||null,liquidityDays:iv.liquidityDays??null,declaredRisk:iv.declaredRisk||null,...ivAt(iv,m)}))}; } };'
].join("\n");
vm.runInContext(code, context, { filename: "núcleo-compatível.js" });

module.exports = context.core;
module.exports.subset=function(state,month,filters={}){
 const snap=module.exports.snapshot(state,month);
 const items=snap.items.filter(i=>!i.ign&&(!filters.category||i.cat===filters.category||i.sub===filters.category)&&(!filters.person||(state.cartoes[i.cardKey]||{}).resp===filters.person));
 const manuais=items.map(i=>({id:i.id,date:module.exports.isoD(i.date),desc:i.desc,val:i.val,cat:i.cat,sub:i.sub,tipo:i.tipo,meio:i.cardKey,parc:i.mEnd-i.m+1}));
 const edicoes=Object.fromEntries(items.map(i=>[i.id,{mes:i.m,naoEst:true}]));
 return {...state,arquivos:[],manuais,edicoes,familyCashLinks:[],familyCashCosts:[]};
};
