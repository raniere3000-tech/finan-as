const {randomUUID}=require("node:crypto");
const core=require("./core.cjs");
const knowledge=require("./knowledge.cjs");
const intents=[
 [7,/parcela|previs|fluxo|futuro|sazon/i],[9,/meta|objetivo|reserva|viagem/i],
 [8,/invest|patrim|rendimento|rentabil|juros compostos|\bcdb\b|\blci\b|\blca\b|tesouro|\betf\b|\bfii\b|aç[õo]es/i],[5,/econom|assinatura|cortar gastos|evit[aá]ve/i],
 [6,/orçamento|orcamento|limite|d[ií]vida|renda|famil/i],[4,/duplic|auditor|estorno|incomum|tarifa|multa|juros cobrados/i],
 [12,/alerta|vencimento|lembrete|calend[aá]rio/i],[3,/classific|categoria|estabelecimento/i],[11,/relat[oó]rio|resumo anual/i]
];
function interpret(v,text,month,context){
 const previous=context||v.chat?.at(-1);
 let period=month;
 const iso=text.match(/\b(20\d{2})-(0[1-9]|1[0-2])\b/);
 if(iso)period=Number(iso[1])*12+Number(iso[2])-1;
 else if(/m[eê]s passado|m[eê]s anterior/i.test(text))period=month-1;
 else if(/mesmo per[ií]odo|nesse m[eê]s/i.test(text)&&previous)period=previous.month;
 const agents=intents.filter(([,pattern])=>pattern.test(text)).map(([id])=>id);
 if(/diagn[oó]stico|plano completo|planejamento financeiro|planeje minhas finanças|an[aá]lise (completa|geral)/i.test(text))agents.push(4,5,6,7,8,9,12);
 if(!agents.length&&/e (agora|depois)|explique|continue|mais detalhes/i.test(text)&&previous)agents.push(...(previous.agents||[previous.agent]).filter(id=>[1,3,4,5,6,7,8,9,11,12].includes(id)));
 if(!agents.length)agents.push(1);
 return {month:period,agents:[...new Set(agents)],changing:/\b(apague|exclua|altere|edite|transfira|pague|compre)\b/i.test(text)};
}
function preference(v,text){
 if(typeof text!=="string"||text.length>500)return null;
 const normalized=text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const matchName=(name)=>normalized.includes(name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase());
 if(/nao (?:sugira|recomende).*cort|prote(?:ja|ger).*despesa/.test(normalized)){
   const category=core.snapshot(v.state,core.monthIndex(new Date())).configuration.cats.find(c=>matchName(c.nome));
   if(category)return {key:"protected:"+category.nome,value:true,agent:5,type:"preferências",description:"Proteger despesas de "+category.nome};
 }
 if(/prioriz|prioridade alta/.test(normalized)){
   const goal=Object.keys(v.state.alvos||{}).find(matchName);
   if(goal)return {key:"goal:"+goal,value:{...v.state.alvos[goal],priority:"alta"},agent:9,type:"estratégica",description:"Priorizar a meta "+goal};
 }
 if(/(?:prefiro|quero|preferencia).*relatorio/.test(normalized)){
   const period=/seman/.test(normalized)?"week":/anua/.test(normalized)?"year":/mensa/.test(normalized)?"month":null;
   if(period)return {key:"report:preferences",value:{period,format:/excel|xlsx/.test(normalized)?"xlsx":/csv/.test(normalized)?"csv":"html"},agent:11,type:"preferências",description:"Guardar formato e periodicidade de relatórios"};
 }
 if(/(?:meu perfil|perfil de risco|prefiro investimentos)/.test(normalized)){
   const risk=["conservador","moderado","arrojado"].find(r=>normalized.includes(r));
   if(risk)return {key:"preference:risk",value:risk,agent:8,type:"preferências",description:"Guardar perfil de risco declarado: "+risk};
 }
 return null;
}
function confirmPreference(v,text,confirm){
 if(!confirm)throw Error("Confirme a preferência interpretada.");
 const proposal=preference(v,text);if(!proposal)throw Error("Não foi reconhecida uma preferência permitida.");
 require("./learning.cjs").record(v,{...proposal,source:"commands",explicit:true});
 return {saved:true,description:proposal.description};
}
function answer(v,text,month,remember,override,context){
 if(typeof text!=="string"||!text.trim()||text.length>500)throw Error("Escreva uma pergunta de até 500 caracteres.");
 const plan=interpret(v,text,month,context);
 if(override?.length&&!plan.changing)plan.agents=[...new Set(override.filter(id=>[1,3,4,5,6,7,8,9,11,12].includes(id)))];
 if(!Number.isInteger(plan.month)||plan.month<22800||plan.month>26400)throw Error("Período fora do intervalo suportado.");
 const analyze=require("./engine.cjs").analyze;
 const results=plan.changing?[]:plan.agents.map(agent=>({agent,result:analyze(v,agent,plan.month)}));
 const money=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
 const summary=analyze(v,1,plan.month);
 const narrative=plan.changing?"Use os controles com prévia e confirmação para alterações financeiras.":`No período selecionado, as receitas conhecidas somam ${money.format(summary.income/100)}, as despesas ${money.format(summary.expenses/100)} e a diferença ${money.format(summary.balance/100)}.`;
 const output=plan.changing?{message:narrative}:results.length===1?results[0].result:{message:narrative,analyses:results,priorities:results.flatMap(r=>r.agent===12?(r.result.alerts||[]).filter(a=>a.priority==="alta"):[]),knowledgeUsed:knowledge.evidence(v,1)};
 const result={preferenceProposal:preference(v,text),id:randomUUID(),query:text,agent:plan.agents[0]||1,agents:plan.agents,output,message:narrative,created:new Date().toISOString(),source:"Banco privado do servidor",month:plan.month,lastImport:v.lastImport};
 if(remember){
   v.chat.push(result);v.chat=v.chat.slice(-50);
   require("./learning.cjs").record(v,{id:"command:"+result.id,source:"commands",agent:1,reference:result.id,key:"command:"+result.id,value:{agents:plan.agents,month:plan.month},type:"episódica"});
 }
 return result;
}
module.exports={interpret,answer,preference,confirmPreference};
