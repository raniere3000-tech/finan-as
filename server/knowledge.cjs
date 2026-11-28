const permissions = {
  1:["sharing:","priority:","goal:","protected:","preference:","feedback:","forecast:","performance:"],
  2:["import:","format:"],3:["payer:","category:","merchant:","feedback:"],
  4:["payer:","sharing:","audit:","feedback:","recurrence:"],5:["protected:","recurrence:","feedback:","savings:"],
  6:["profile:","goal:","budget:","preference:"],7:["forecast:","recurrence:","profile:"],
  8:["investment:","goal:","preference:risk"],9:["goal:","profile:","priority:"],
  10:["price:"],11:["report:","preference:report"],12:["notification:","reminder:","recurrence:"]
};
for(let agent=1;agent<=12;agent++)permissions[agent].push("onboarding:");
function relevant(v,agent){
  const now=Date.now();
  return (v.learning?.knowledge||[]).filter(k=>k.status==="ativo" &&
    !k.key.includes(":candidate:") && (v.learning?.sharing!==false||k.agent===agent) && (k.explicit||k.approved||k.confidence>=0.7) &&
    (!k.validUntil||Date.parse(k.validUntil)>now) &&
    (!k.agents||k.agents.includes(agent)) &&
    (permissions[agent]||[]).some(prefix=>k.key.startsWith(prefix)));
}
function value(v,agent,key,fallback){
  return relevant(v,agent).find(k=>k.key===key)?.value ?? fallback;
}
function rejected(v,reference,context,now=Date.now()){
  const events=(v.learning?.events||[]).filter(e=>["approved","rejected"].includes(e.source)&&e.reference===reference&&e.value?.context===context);
  const latest=events.at(-1);
  return !!latest&&latest.source==="rejected"&&now-Date.parse(latest.date)<30*86400000;
}
function evidence(v,agent){
  return relevant(v,agent).map(k=>({id:k.id,key:k.key,version:k.version,confidence:k.confidence}));
}
module.exports={relevant,value,rejected,evidence};
