const {randomUUID}=require("node:crypto");
const sources=["imports","corrections","commands","approved","rejected","outcomes"];
function init(v){
  v.learning ||= {};
  Object.assign(v.learning,{events:v.learning.events||[],knowledge:v.learning.knowledge||[],cursor:v.learning.cursor||0,paused:!!v.learning.paused,mode:v.learning.mode||"híbrido",sources:{...Object.fromEntries(sources.map(s=>[s,true])),...v.learning.sources},blocked:v.learning.blocked||[]});
  return v.learning;
}
function record(v,{id=randomUUID(),source,agent,reference,key,value,type="preferências",explicit=false}){
  const l=init(v);
  if(!sources.includes(source)||l.paused||!l.sources[source]||l.events.some(e=>e.id===id)||l.blocked.includes(key))return;
  if(!["episódica","semântica","procedimental","preferências","desempenho","estratégica"].includes(type))throw Error("Tipo de memória inválido.");
  if(typeof key!=="string"||key.length>160||(JSON.stringify(value)||"").length>2000)throw Error("Memória acima do limite.");
  const event={id,source,agent,reference,key,value,type,explicit,date:new Date().toISOString()};
  l.events.push(event);
  if((explicit&&l.mode!=="diário")||l.mode==="imediato")apply(l,event);
}
function apply(l,event){
  const old=l.knowledge.find(k=>k.key===event.key);
  if(l.knowledge.some(k=>k.evidence.includes(event.id)))return;
  const candidate={id:old?.id||randomUUID(),key:event.key,value:event.value,type:event.type,agent:event.agent,explicit:event.explicit,confidence:event.explicit?1:0.4,status:event.explicit?"ativo":"revisão",date:event.date,evidence:[...(old?.evidence||[]),event.id],version:(old?.version||0)+1,history:old?[...(old.history||[]),{value:old.value,status:old.status,explicit:old.explicit,version:old.version}].slice(-20):[]};
  if(old?.explicit&&!event.explicit){candidate.status="conflito";candidate.id=randomUUID();candidate.key=event.key+":candidate:"+event.id;l.knowledge.push(candidate);return;}
  if(old)Object.assign(old,candidate);else l.knowledge.push(candidate);
}
function consolidate(v){
  const l=init(v);if(l.paused||l.mode==="imediato")return;
  const events=l.events.slice(l.cursor);
  for(const event of events)if(!l.blocked.includes(event.key))apply(l,event);
  if(events.some(event=>event.source==="imports")&&l.sources.imports){
    const core=require("./core.cjs");
    const snapshot=core.snapshot(v.state,core.monthIndex(new Date()));
    const origin=events.filter(event=>event.source==="imports").at(-1);
    for(const subscription of snapshot.economy.ass){
      const key="recurrence:"+subscription.k;
      if(l.blocked.includes(key))continue;
      apply(l,{id:"derived:"+origin.id+":"+key,key,value:{merchant:subscription.k,months:subscription.meses,amountCents:Math.round(subscription.v*100)},type:"semântica",agent:5,explicit:false,date:origin.date});
      const candidate=l.knowledge.find(k=>k.key===key);
      if(candidate&&!candidate.explicit)candidate.confidence=Math.min(0.9,0.5+subscription.meses*0.1);
    }
    const profileKey="profile:observed-income";
    if(!l.blocked.includes(profileKey)){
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
    l.blocked.push(k.key);
    const consumed=new Set(l.events.slice(0,l.cursor).map(e=>e.id));
    l.events=l.events.filter(e=>e.key!==k.key);l.cursor=l.events.filter(e=>consumed.has(e.id)).length;
    l.knowledge=l.knowledge.filter(item=>item.key!==k.key&&!item.evidence.some(e=>k.evidence.includes(e)));
    return;
  }
  if(action==="rollback"){
    const old=k.history.pop();if(!old)throw Error("Versão anterior indisponível.");
    Object.assign(k,old);return;
  }
  if(!["approve","reject","edit"].includes(action))throw Error("Ação inválida.");
  k.history.push({value:k.value,status:k.status,explicit:k.explicit,version:k.version});
  k.version++;k.date=new Date().toISOString();
  if(action==="edit"){if((JSON.stringify(value)||"").length>2000)throw Error("Valor acima do limite.");k.value=value;k.explicit=true;}
  k.status=action==="reject"?"rejeitado":"ativo";
}
module.exports={init,record,consolidate,change,sources};
