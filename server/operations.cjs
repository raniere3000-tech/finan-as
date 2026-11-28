const {randomUUID,createHash}=require("node:crypto");
const core=require("./core.cjs");
const learning=require("./learning.cjs");

function init(v){
  v.custom ||= [];
  v.forecasts ||= [];
  v.chat ||= [];
  v.settings ||= {concurrency:1,economic:true,driveMinutes:15};
  learning.init(v);
}
function customManifest(input){
  if(!input || typeof input.name!=="string" || !input.name.trim() || input.name.length>80)throw Error("Informe um nome de até 80 caracteres.");
  if(![1,3,4,5,6,7,8,9,11,12].includes(input.task))throw Error("Escolha uma análise local permitida.");
  const minutes=Number(input.minutes||0);
  if(!Number.isInteger(minutes)||minutes<0||minutes>525600||(minutes>0&&minutes<15))throw Error("Intervalo mínimo de 15 minutos.");
  const category=String(input.category||"").slice(0,100);
  return {name:input.name.trim(),task:input.task,category,minutes,output:"painel"};
}
function describeCustom(description){
 if(typeof description!=="string"||description.length>500)throw Error("Descreva a tarefa em até 500 caracteres.");
 const normalized=description.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 if(/execute|codigo|javascript|shell|https?:|apague|pague|transfira/.test(normalized))throw Error("Descreva somente uma análise financeira permitida.");
 const tasks=[[5,/econom|assinatura/],[6,/orcamento|divida|familia/],[7,/previs|fluxo|parcela/],[8,/invest|patrim/],[9,/meta|reserva/],[4,/auditor|duplic|estorno/],[12,/alerta|lembrete|vencimento/],[3,/classific|categoria/],[11,/relatorio/],[1,/resumo|coordenador/]];
 const task=tasks.find(([,pattern])=>pattern.test(normalized))?.[0];if(!task)throw Error("Não foi identificada uma análise permitida.");
 const interval=description.match(/a cada (\d+) (minuto|hora|dia)/i);
 const minutes=interval?Number(interval[1])*({minuto:1,hora:60,dia:1440}[interval[2].toLowerCase()]):/diari|todo dia/.test(normalized)?1440:/seman/.test(normalized)?10080:0;
 const category=description.match(/categoria ["“]([^"”]+)["”]/i)?.[1]||"";
 return customManifest({name:description.slice(0,80),task,category,minutes});
}
function previewCustom(v,input){
  const manifest=typeof input==="string"?describeCustom(input):customManifest(input);
  const fixture=core.blank();
  fixture.manuais=[{id:"synthetic",date:"2026-10-01",desc:"Teste sintético",tipo:"Saída",cat:manifest.category||"OUTROS",val:25}];
  return {manifest,synthetic:true,result:require("./engine.cjs").analyze({...require("./engine.cjs").initial(),state:fixture},manifest.task,24321)};
}
function validateState(value) {
  if (!value || value.versao!==3 || !Array.isArray(value.manuais) || !Array.isArray(value.arquivos)) throw Error("JSON financeiro incompatível.");
  if (!value.cartoes || typeof value.cartoes!=="object" || Array.isArray(value.cartoes) || !value.edicoes || typeof value.edicoes!=="object" || Array.isArray(value.edicoes)) throw Error("Cadastros financeiros inválidos.");
  for (const field of ["regras","invest"]) if (value[field]!==undefined && !Array.isArray(value[field])) throw Error("Lista financeira inválida.");
  function inspect(node, depth=0) {
    if (depth>30) throw Error("JSON acima do limite de profundidade.");
    if (!node || typeof node!=="object") return;
    for (const [key,item] of Object.entries(node)) {
      if (["__proto__","prototype","constructor"].includes(key)) throw Error("JSON contém uma chave não permitida.");
      inspect(item,depth+1);
    }
  }
  inspect(value);
  require("../src/sharing.js").validate(value);
  require("../src/companies.js").validate(value);
  require("../src/capilux.js").validate(value);
  require("../src/journey.js").validate(value);require("../src/capi-world.js").validate(value);
  for (const entry of value.manuais) {
    const date = typeof entry.date==="string" ? new Date(entry.date+"T12:00:00Z") : null;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0,10)!==entry.date) throw Error("Lançamento manual com data inválida.");
    if (!Number.isFinite(Number(entry.val)) || !Number.isSafeInteger(Math.round(Number(entry.val)*100))) throw Error("Lançamento manual com valor inválido.");
  }
  core.snapshot(value,core.monthIndex(new Date()));
}
function changeState(v,next){
  if(Object.keys(v.state.journey?.answers||{}).length&&!next.journey)throw Error("Esta cópia não contém sua jornada. Atualize o cliente antes de substituir o cofre.");
  if(v.state.sharing?.expenses.length&&!next.sharing)throw Error("Esta cópia não contém os compartilhamentos. Atualize o cliente antes de substituir o cofre.");
  validateState(next);
  init(v);
  const before=v.state;
  if(before.journey&&next.journey&&next.journey.revision<before.journey.revision)next.journey=structuredClone(before.journey);
  for(const rule of next.regras||[]){
    const old=(before.regras||[]).find(r=>r.k===rule.k);
    if(!old || old.t!==rule.t){
      const id="correction:"+createHash("sha256").update(JSON.stringify(rule)).digest("hex");
      learning.record(v,{id,source:"corrections",agent:3,reference:rule.k,key:"category:"+(rule.k.length>140?"hash:"+createHash("sha256").update(rule.k).digest("hex"):rule.k),value:{target:rule.t,merchant:rule.k},explicit:true,type:"procedimental"});
    }
  }
  for(const company of next.companies||[]){if(JSON.stringify(company)!==JSON.stringify((before.companies||[]).find(c=>c.id===company.id)))learning.record(v,{source:"corrections",agent:3,key:"merchant:company:"+company.id,value:{id:company.id,name:company.name,aliases:company.aliases.slice(0,8)},explicit:true,type:"procedimental"});}
  for(const [name,goal] of Object.entries(next.alvos||{})){
    if(JSON.stringify(goal)!==JSON.stringify((before.alvos||{})[name])){
      const id="goal:"+createHash("sha256").update(JSON.stringify([name,goal])).digest("hex");
      learning.record(v,{id,source:"corrections",agent:9,reference:name,key:"goal:"+name,value:goal,explicit:true,type:"estratégica"});
    }
  }
  for(const [key,limit] of Object.entries(next.orc||{})){
    if(limit!==(before.orc||{})[key])learning.record(v,{id:"budget:"+createHash("sha256").update(JSON.stringify([key,limit,next.atualizado])).digest("hex"),source:"corrections",agent:6,key:"budget:"+key,value:{limitCents:Math.round(Number(limit)*100)},explicit:true,type:"procedimental"});
  }
  next.familyCashLinks=v.state.familyCashLinks||[];next.familyCashCosts=v.state.familyCashCosts||[];
  v.state=next;
  require("./journey.cjs").syncFromState(v,before);require("./capi-world.cjs").preserveTrusted(v,before);
  v.rev++;
}
function learnImport(v,source,hash){
  learning.record(v,{id:"import:"+hash,source:"imports",agent:2,reference:source.id,key:"import:"+hash,value:{format:source.name.split(".").pop().toLowerCase()},type:"episódica"});
}
function freeze(v,month){
  init(v);
  if(!Number.isInteger(month))throw Error("Mês inválido.");
  const current=core.monthIndex(new Date());
  if(month<current)throw Error("Previsões históricas não podem ser criadas retroativamente.");
  const previous=v.forecasts.find(f=>f.month===month);
  if(previous)return previous;
  const projected=require("./forecast.cjs").project(v,month-1,1).projection[0];
  const forecast={id:randomUUID(),month,base:projected.base,adjustment:projected.adjustment,predicted:projected.estimatedExpenses,created:new Date().toISOString(),availableThrough:current,observed:null};
  v.forecasts.push(forecast);
  return forecast;
}
function observe(v,id,actual,complete){
  init(v);
  const f=v.forecasts.find(f=>f.id===id);
  if(!f)throw Error("Previsão ausente.");
  if(!complete||f.month>=core.monthIndex(new Date())||f.availableThrough>f.month)throw Error("Confirme um período fechado e completo.");
  if(!Number.isSafeInteger(actual)||actual<0)throw Error("Informe centavos inteiros.");
  f.observed=actual;f.error=Math.abs(actual-f.predicted);f.bias=actual-f.predicted;
  const samples=v.forecasts.filter(f=>f.observed!==null).sort((a,b)=>a.month-b.month);
  learning.record(v,{id:"outcome:"+f.id+":"+actual,source:"outcomes",agent:7,reference:f.id,key:"forecast:"+f.id,value:{absoluteError:f.error,bias:f.bias},type:"desempenho"});
  const required=v.learning.minimumSamples||6;
  if(samples.length<required)return {samples:samples.length,status:"dados insuficientes"};
  const validationSize=Math.max(2,Math.floor(required/3));
  const train=samples.slice(-required,-validationSize),validation=samples.slice(-validationSize);
  const adjustment=Math.round(train.reduce((s,f)=>s+f.observed-(f.base??f.predicted),0)/train.length);
  const bounded=Math.max(-v.learning.adjustmentLimit,Math.min(v.learning.adjustmentLimit,adjustment));
  const baseline=validation.reduce((s,f)=>s+f.error,0);
  const adjusted=validation.reduce((s,f)=>s+Math.abs(f.observed-(f.base??f.predicted)-bounded),0);
  let applied=false;
  if(adjusted<baseline&&!v.learning.paused&&v.learning.autoCalibrate&&v.learning.sources.outcomes){
    const eventId="calibration:"+createHash("sha256").update(JSON.stringify(samples.slice(-required).map(f=>[f.id,f.observed,f.base,f.predicted]))).digest("hex");
    learning.record(v,{id:eventId,source:"outcomes",agent:7,key:"forecast:adjustment",value:{cents:bounded,samples:required,baseline,adjusted,validAfter:samples.at(-1).month+1},type:"semântica"});
    learning.consolidate(v);
    const parameter=v.learning.knowledge.find(k=>k.evidence.includes(eventId));
    if(parameter&&!parameter.key.includes(":candidate:")){parameter.status="ativo";parameter.confidence=0.8;applied=true;}
  }
  return {samples:samples.length,baseline,adjusted,status:applied?"ajuste validado aplicado":"versão anterior preservada"};
}
function applyLearnedRule(v,id,confirm,revision){
  init(v);
  const knowledge=v.learning.knowledge.find(k=>k.id===id);
  if(!knowledge||knowledge.status!=="ativo"||!knowledge.key.startsWith("category:")||knowledge.key.includes(":candidate:"))throw Error("Aprove uma regra de categoria antes de aplicá-la.");
  const key=(knowledge.value?.merchant||knowledge.key.slice(9)).toLowerCase(),target=knowledge.value?.target;
  const snapshot=core.snapshot(v.state,core.monthIndex(new Date()));
  const valid=snapshot.configuration.cats.some(c=>c.nome===target)||snapshot.configuration.subs.some(s=>s[0]===target);
  if(!valid||!key.trim()||key.length>1000)throw Error("A categoria da regra precisa existir nos cadastros.");
  const preview={merchant:key,target,affected:snapshot.rawItems.filter(i=>i.desc.toLowerCase().includes(key)&&!i.edited).length,rev:v.rev};
  if(!confirm)return preview;
  if(revision!==v.rev)throw Error("Os dados mudaram. Revise a prévia novamente.");
  const old=(v.state.regras||[]).find(r=>r.k===key);
  v.state.regras=(v.state.regras||[]).filter(r=>r.k!==key);
  v.state.regras.unshift({k:key,t:target,ex:old?.ex||[],em:require("./calendar.cjs").dateToday()});
  v.rev++;
  return {...preview,applied:true,rev:v.rev};
}
function assistant(v,text,month,remember){
  init(v);
  return require("./coordinator.cjs").answer(v,text,month,remember);
}

module.exports={init,validateState,customManifest,describeCustom,previewCustom,changeState,learnImport,freeze,observe,applyLearnedRule,assistant};
