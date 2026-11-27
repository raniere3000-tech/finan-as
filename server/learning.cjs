const {randomUUID,createHash}=require("node:crypto");
const tombstone=key=>"sha256:"+createHash("sha256").update(String(key)).digest("hex");
const blocked=(l,key)=>l.blocked.includes(key)||l.blocked.includes(tombstone(key));
function version(k){return {value:JSON.parse(JSON.stringify(k.value??null)),status:k.status,explicit:k.explicit,approved:!!k.approved,confidence:k.confidence,version:k.version,date:k.date,evidence:[...(k.evidence||[])],agents:k.agents,validUntil:k.validUntil};}
const sources=["imports","corrections","commands","approved","rejected","outcomes"];
function init(v){
  v.learning ||= {};
  Object.assign(v.learning,{events:v.learning.events||[],knowledge:v.learning.knowledge||[],cursor:v.learning.cursor||0,paused:!!v.learning.paused,mode:v.learning.mode||"híbrido",sharing:v.learning.sharing!==false,autoCalibrate:v.learning.autoCalibrate!==false,sources:{...Object.fromEntries(sources.map(s=>[s,true])),...v.learning.sources},blocked:(v.learning.blocked||[]).map(key=>key.startsWith("sha256:")?key:tombstone(key)),minimumSamples:v.learning.minimumSamples||6,adjustmentLimit:v.learning.adjustmentLimit??50000});
  return v.learning;
}
function record(v,{id=randomUUID(),source,agent,reference,key,value,type="preferências",explicit=false}){
  const l=init(v);
  if(!sources.includes(source)||l.paused||!l.sources[source]||l.events.some(e=>e.id===id)||blocked(l,key))return;
  if(!["episódica","semântica","procedimental","preferências","desempenho","estratégica"].includes(type))throw Error("Tipo de memória inválido.");
  if(typeof key!=="string"||key.length>160||(JSON.stringify(value)||"").length>2000)throw Error("Memória acima do limite.");
  const event={id,source,agent,reference,key,value,type,explicit,consent:{sourceEnabled:true,explicit},date:new Date().toISOString()};
  l.events.push(event);
  if((explicit&&l.mode!=="diário")||l.mode==="imediato")apply(l,event);
}
function apply(l,event){
  const old=l.knowledge.find(k=>k.key===event.key);
  if(l.knowledge.some(k=>k.evidence.includes(event.id)))return;
  const candidate={id:old?.id||randomUUID(),key:event.key,value:event.value,type:event.type,agent:event.agent,explicit:event.explicit,confidence:event.explicit?1:0.4,status:event.explicit?"ativo":"revisão",date:event.date,evidence:[...(old?.evidence||[]),event.id],version:(old?.version||0)+1,history:old?[...(old.history||[]),version(old)].slice(-20):[]};
  if(old?.explicit&&!event.explicit){candidate.status="conflito";candidate.id=randomUUID();candidate.key=event.key+":candidate:"+event.id;l.knowledge.push(candidate);return;}
  if(old)Object.assign(old,candidate);else l.knowledge.push(candidate);
}
function consolidate(v){
  const l=init(v);if(l.paused||l.mode==="imediato")return;
  const events=l.events.slice(l.cursor);
  for(const event of events)if(!blocked(l,event.key))apply(l,event);
  if(events.some(event=>event.source==="imports")&&l.sources.imports){
    const core=require("./core.cjs");
    const snapshot=core.snapshot(v.state,core.monthIndex(new Date()));
    const origin=events.filter(event=>event.source==="imports").at(-1);
    for(const pattern of require("./patterns.cjs").recurring(snapshot.items,core.monthIndex(new Date()))){
      if(blocked(l,pattern.key))continue;
      const {key,...value}=pattern;
      apply(l,{id:"derived:"+origin.id+":"+key,key,value,type:"semântica",agent:7,explicit:false,date:origin.date});
      const candidate=l.knowledge.find(k=>k.key===key);
      if(candidate&&!candidate.explicit){candidate.confidence=pattern.frequency==="annual"?0.85:pattern.frequency==="irregular"?0.6:Math.min(0.95,0.65+pattern.months*0.05);candidate.status=candidate.confidence>=0.8?"ativo":"revisão";}
    }
    const profileKey="profile:observed-income";
    if(!blocked(l,profileKey)){
      const amounts=snapshot.items.filter(i=>!i.ign&&i.tipo==="Entrada").reduce((out,item)=>{out[item.m]=(out[item.m]||0)+Math.round(item.val*100);return out;},{});
      apply(l,{id:"derived:"+origin.id+":"+profileKey,key:profileKey,value:{monthlyIncome:amounts,coverage:"Receitas históricas presentes nos arquivos"},type:"semântica",agent:6,explicit:false,date:origin.date});
      const income=l.knowledge.find(k=>k.key===profileKey);
      if(income&&!income.explicit&&Object.keys(amounts).length>=3){income.confidence=0.8;income.status="ativo";}
    }
  }
  l.cursor=l.events.length;
}
function change(v,id,action,value){
  const l=init(v),k=l.knowledge.find(k=>k.id===id);
  if(!k)throw Error("Aprendizado ausente.");
  if(action==="delete"){
    l.blocked.push(tombstone(k.key));
    if(k.key.startsWith("category:")&&!k.key.includes(":candidate:")){
      const merchant=String(k.value?.merchant||k.key.slice(9)).toLowerCase();
      const before=(v.state.regras||[]).length;
      v.state.regras=(v.state.regras||[]).filter(rule=>rule.k.toLowerCase()!==merchant);
      if(v.state.regras.length!==before)v.rev++;
    }
    if(k.key.startsWith("format:")&&!k.key.includes(":candidate:"))v.importMappings=(v.importMappings||[]).filter(m=>m.prefix!==k.key.slice(7));
    if(k.key.startsWith("payer:")&&!k.key.includes(":candidate:")&&v.state.sharing){const person=v.state.sharing.participants.find(p=>p.id===k.value?.personId);if(person){person.aliases=person.aliases.filter(a=>require("../src/sharing.js").norm(a)!==require("../src/sharing.js").norm(k.value.alias));v.state.sharing.revision++;v.rev++;}}
    const consumed=new Set(l.events.slice(0,l.cursor).map(e=>e.id));
    l.events=l.events.filter(e=>e.key!==k.key);l.cursor=l.events.filter(e=>consumed.has(e.id)).length;
    l.knowledge=l.knowledge.filter(item=>item.key!==k.key&&!item.key.startsWith(k.key+":candidate:")&&(k.key.includes(":candidate:")||!item.evidence.some(e=>k.evidence.includes(e))));
    return;
  }
  if(action==="rollback"){
    const old=k.history.pop();if(!old)throw Error("Versão anterior indisponível.");
    Object.assign(k,old);return;
  }
  if(action==="approve"&&k.key.includes(":candidate:")){
    const original=l.knowledge.find(item=>item.key===k.key.split(":candidate:")[0]);
    if(!original)throw Error("O conhecimento original foi removido. Registre uma nova preferência.");
    original.history||=[];original.history.push(version(original));
    Object.assign(original,{value:JSON.parse(JSON.stringify(k.value)),status:"ativo",approved:true,explicit:true,confidence:1,version:original.version+1,date:new Date().toISOString(),evidence:[...new Set([...original.evidence,...k.evidence])]});
    k.history.push(version(k));k.version++;k.status="rejeitado";return;
  }
  if(action==="metadata"){
    if(value.agents!==undefined&&(!Array.isArray(value.agents)||value.agents.some(id=>!Number.isInteger(id)||id<1||id>12)))throw Error("Agentes inválidos.");
    if(value.validUntil&&(!Number.isFinite(Date.parse(value.validUntil))))throw Error("Validade inválida.");
    k.history.push(version(k));k.version++;k.agents=value.agents;k.validUntil=value.validUntil||null;return;
  }
  if(!["approve","reject","edit"].includes(action))throw Error("Ação inválida.");
  k.history.push(version(k));
  k.version++;k.date=new Date().toISOString();
  if(action==="edit"&&k.key.startsWith("format:")&&!k.key.includes(":candidate:")){
    value=require("./import-mapping.cjs").validate(value);
    if(value.prefix!==k.key.slice(7))throw Error("Mantenha o prefixo original ou cadastre um novo mapeamento validado.");
    v.importMappings=(v.importMappings||[]).filter(m=>m.prefix!==value.prefix);v.importMappings.push(value);
  }
  if(action==="edit"){if(k.key.startsWith("category:")&&typeof value==="string")value={...(k.value||{}),target:value};if((JSON.stringify(value)||"").length>2000)throw Error("Valor acima do limite.");k.value=value;k.explicit=true;}
  k.status=action==="reject"?"rejeitado":"ativo";
  k.approved=action==="approve"||action==="edit";
}
function statistics(v){
 const l=init(v),days={};
 for(const e of l.events){const day=e.date?.slice(0,10);if(day)days[day]=(days[day]||0)+1;}
 const agents=(v.agents||[]).map(a=>({agent:a.id,completed:a.metrics?.completed||0,failed:(v.jobs||[]).filter(j=>j.agent===a.id&&j.status==="erro").length,rejections:l.events.filter(e=>e.agent===a.id&&e.source==="rejected").length,falsePositives:l.events.filter(e=>e.agent===a.id&&a.id===4&&e.source==="rejected"&&/^(anomaly|duplicate):/.test(e.reference||"")).length,meanDurationMs:a.metrics?.completed?Math.round(a.metrics.totalMs/a.metrics.completed):null}));
 const forecasts=(v.forecasts||[]).filter(f=>f.observed!==null&&Number.isFinite(f.error));
 return {timeline:Object.entries(days).sort().slice(-30).map(([day,count])=>({day,count})),agents,forecastMAE:forecasts.length?Math.round(forecasts.reduce((s,f)=>s+f.error,0)/forecasts.length):null};
}
module.exports={init,record,consolidate,change,sources,statistics};
