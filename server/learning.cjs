const {randomUUID,createHash}=require("node:crypto");
const tombstone=key=>"sha256:"+createHash("sha256").update(String(key)).digest("hex");
const blocked=(l,key)=>l.blocked.includes(key)||l.blocked.includes(tombstone(key));
function version(k){return {value:JSON.parse(JSON.stringify(k.value??null)),status:k.status,explicit:k.explicit,approved:!!k.approved,confidence:k.confidence,version:k.version,date:k.date,evidence:[...(k.evidence||[])],agents:k.agents,validUntil:k.validUntil};}
const sources=["imports","corrections","commands","approved","rejected","outcomes"];
function init(v){
  v.learning ||= {};
  Object.assign(v.learning,{events:v.learning.events||[],knowledge:v.learning.knowledge||[],cursor:v.learning.cursor||0,paused:!!v.learning.paused,mode:v.learning.mode||"híbrido",sources:{...Object.fromEntries(sources.map(s=>[s,true])),...v.learning.sources},blocked:(v.learning.blocked||[]).map(key=>key.startsWith("sha256:")?key:tombstone(key)),minimumSamples:v.learning.minimumSamples||6,adjustmentLimit:v.learning.adjustmentLimit??50000});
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
    for(const subscription of snapshot.economy.ass){
      const key="recurrence:"+subscription.k;
      if(blocked(l,key))continue;
      apply(l,{id:"derived:"+origin.id+":"+key,key,value:{merchant:subscription.k,months:subscription.meses,amountCents:Math.round(subscription.v*100)},type:"semântica",agent:5,explicit:false,date:origin.date});
      const candidate=l.knowledge.find(k=>k.key===key);
      if(candidate&&!candidate.explicit)candidate.confidence=Math.min(0.9,0.5+subscription.meses*0.1);
    }
    const profileKey="profile:observed-income";
    if(!blocked(l,profileKey)){
      const amounts=snapshot.items.filter(i=>!i.ign&&i.tipo==="Entrada").reduce((out,item)=>{out[item.m]=(out[item.m]||0)+Math.round(item.val*100);return out;},{});
      apply(l,{id:"derived:"+origin.id+":"+profileKey,key:profileKey,value:{monthlyIncome:amounts,coverage:"Receitas históricas presentes nos arquivos"},type:"semântica",agent:6,explicit:false,date:origin.date});
    }
  }
  l.cursor=l.events.length;
}
function change(v,id,action,value){
  const l=init(v),k=l.knowledge.find(k=>k.id===id);
  if(!k)throw Error("Aprendizado ausente.");
  if(action==="delete"){
    l.blocked.push(tombstone(k.key));
    const consumed=new Set(l.events.slice(0,l.cursor).map(e=>e.id));
    l.events=l.events.filter(e=>e.key!==k.key);l.cursor=l.events.filter(e=>consumed.has(e.id)).length;
    l.knowledge=l.knowledge.filter(item=>item.key!==k.key&&!item.evidence.some(e=>k.evidence.includes(e)));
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
  if(action==="edit"){if(k.key.startsWith("category:")&&typeof value==="string")value={...(k.value||{}),target:value};if((JSON.stringify(value)||"").length>2000)throw Error("Valor acima do limite.");k.value=value;k.explicit=true;}
  k.status=action==="reject"?"rejeitado":"ativo";
  k.approved=action==="approve"||action==="edit";
}
module.exports={init,record,consolidate,change,sources};
