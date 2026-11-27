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
function previewCustom(v,input){
  const manifest=customManifest(input);
  const fixture=core.blank();
  fixture.manuais=[{id:"synthetic",date:"2026-10-01",desc:"Teste sintético",tipo:"Saída",cat:manifest.category||"OUTROS",val:25}];
  return {manifest,synthetic:true,result:require("./engine.cjs").analyze({...v,state:fixture},manifest.task,24321)};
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
  for (const entry of value.manuais) {
    const date = typeof entry.date==="string" ? new Date(entry.date+"T12:00:00Z") : null;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0,10)!==entry.date) throw Error("Lançamento manual com data inválida.");
    if (!Number.isFinite(Number(entry.val)) || !Number.isSafeInteger(Math.round(Number(entry.val)*100))) throw Error("Lançamento manual com valor inválido.");
  }
  core.snapshot(value,core.monthIndex(new Date()));
}
function changeState(v,next){
  validateState(next);
  init(v);
  const before=v.state;
  for(const rule of next.regras||[]){
    const old=(before.regras||[]).find(r=>r.k===rule.k);
    if(!old || old.t!==rule.t){
      const id="correction:"+createHash("sha256").update(JSON.stringify(rule)).digest("hex");
      learning.record(v,{id,source:"corrections",agent:3,reference:rule.k,key:"category:"+rule.k,value:{target:rule.t},explicit:true,type:"procedimental"});
    }
  }
  for(const [name,goal] of Object.entries(next.alvos||{})){
    if(JSON.stringify(goal)!==JSON.stringify((before.alvos||{})[name])){
      const id="goal:"+createHash("sha256").update(JSON.stringify([name,goal])).digest("hex");
      learning.record(v,{id,source:"corrections",agent:9,reference:name,key:"goal:"+name,value:goal,explicit:true,type:"estratégica"});
    }
  }
  v.state=next;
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
  const snapshot=core.snapshot(v.state,month);
  const known=snapshot.items.filter(i=>!i.ign&&i.tipo!=="Entrada"&&i.m<=month&&i.mEnd>=month).reduce((sum,i)=>sum+Math.round(i.val*100),0);
  const previous=v.forecasts.find(f=>f.month===month);
  if(previous)return previous;
  const parameter=v.learning.knowledge.find(k=>k.key==="forecast:adjustment"&&k.status==="ativo");
  const adjustment=parameter?.value?.cents||0;
  const forecast={id:randomUUID(),month,base:known,adjustment,predicted:Math.max(0,known+adjustment),created:new Date().toISOString(),availableThrough:current,observed:null};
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
  if(samples.length<6)return {samples:samples.length,status:"dados insuficientes"};
  const train=samples.slice(-6,-2),validation=samples.slice(-2);
  const adjustment=Math.round(train.reduce((s,f)=>s+f.bias,0)/train.length);
  const bounded=Math.max(-50000,Math.min(50000,adjustment));
  const baseline=validation.reduce((s,f)=>s+f.error,0);
  const adjusted=validation.reduce((s,f)=>s+Math.abs(f.observed-f.predicted-bounded),0);
  if(adjusted<baseline){
    const eventId="calibration:"+samples.at(-1).id;
    learning.record(v,{id:eventId,source:"outcomes",agent:7,key:"forecast:adjustment",value:{cents:bounded,samples:6,baseline,adjusted},type:"semântica"});
    learning.consolidate(v);
    const parameter=v.learning.knowledge.find(k=>k.evidence.includes(eventId));
    if(parameter){parameter.status="ativo";parameter.confidence=0.8;}
  }
  return {samples:samples.length,baseline,adjusted,status:adjusted<baseline?"ajuste em revisão":"versão anterior preservada"};
}
function applyLearnedRule(v,id,confirm,revision){
  init(v);
  const knowledge=v.learning.knowledge.find(k=>k.id===id);
  if(!knowledge||knowledge.status!=="ativo"||!knowledge.key.startsWith("category:")||knowledge.key.includes(":candidate:"))throw Error("Aprove uma regra de categoria antes de aplicá-la.");
  const key=knowledge.key.slice(9).toLowerCase(),target=knowledge.value?.target;
  const snapshot=core.snapshot(v.state,core.monthIndex(new Date()));
  const valid=snapshot.configuration.cats.some(c=>c.nome===target)||snapshot.configuration.subs.some(s=>s[0]===target);
  if(!valid||!key.trim()||key.length>160)throw Error("A categoria da regra precisa existir nos cadastros.");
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
  if(typeof text!=="string"||!text.trim()||text.length>500)throw Error("Escreva uma pergunta de até 500 caracteres.");
  const id=/parcela|previs|fluxo/i.test(text)?7:/meta/i.test(text)?9:/invest|patrim/i.test(text)?8:/econom|assinatura/i.test(text)?5:/orçamento|orcamento|limite/i.test(text)?6:/duplic|auditor|estorno|incomum/i.test(text)?4:/alerta|vencimento|lembrete/i.test(text)?12:1;
  const changing=/\b(apague|exclua|altere|edite|transfira|pague|compre)\b/i.test(text);
  const recognized=/saldo|sobra|receita|entrada|despesa|gasto|parcela|previs|fluxo|meta|invest|patrim|econom|assinatura|orçamento|orcamento|limite|duplic|auditor|estorno|incomum|alerta|vencimento|lembrete/i.test(text);
  const output=changing?{message:"Para alterar dados financeiros, utilize os controles com prévia e confirmação. Esta consulta não executou alterações."}:recognized?require("./engine.cjs").analyze(v,id,month):{message:"Posso consultar receitas, despesas, diferença, parcelas, orçamento, investimentos, metas, economia, auditoria e alertas. Selecione o mês no painel."};
  const result={id:randomUUID(),query:text,agent:id,output,created:new Date().toISOString(),source:"Banco privado do servidor",month,lastImport:v.lastImport};
  if(remember){
    v.chat.push(result);v.chat=v.chat.slice(-50);
    learning.record(v,{id:"command:"+result.id,source:"commands",agent:1,reference:result.id,key:"command:"+result.id,value:{agent:id,month},type:"episódica"});
  }
  return result;
}
module.exports={init,validateState,customManifest,previewCustom,changeState,learnImport,freeze,observe,applyLearnedRule,assistant};
