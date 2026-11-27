const core=require("./core.cjs");
const knowledge=require("./knowledge.cjs");
const sum=items=>items.reduce((s,i)=>s+Math.round(i.val*100),0);
function project(v,month,count=12){
  const s=core.snapshot(v.state,month);
  const active=s.items.filter(i=>!i.ign);
  const at=m=>active.filter(i=>i.m<=m&&i.mEnd>=m);
  const history=[month-3,month-2,month-1].map(m=>{
    const rows=at(m);
    return {month:m,count:rows.length,expenses:sum(rows.filter(i=>i.tipo!=="Entrada")),income:sum(rows.filter(i=>i.tipo==="Entrada"))};
  });
  const covered=history.every(row=>row.count>0);
  const average=covered?Math.round(history.reduce((s,r)=>s+r.expenses,0)/3):null;
  const income=covered&&history.some(r=>r.income>0)?Math.round(history.reduce((s,r)=>s+r.income,0)/3):null;
  const parameter=knowledge.value(v,7,"forecast:adjustment",null);
  const learnedAdjustment=parameter&&Number.isSafeInteger(parameter.cents)?parameter.cents:0;
  const projection=Array.from({length:count},(_,n)=>{
    const target=month+n+1;
    const adjustment=!parameter?.validAfter||target>=parameter.validAfter?learnedAdjustment:0;
    const committed=sum(at(target).filter(i=>i.tipo!=="Entrada"));
    const yearAgo=target-12;
    const seasonalRows=yearAgo<month?at(yearAgo).filter(i=>i.tipo!=="Entrada"):[];
    const priorSeason=target-24<month?at(target-24).filter(i=>i.tipo!=="Entrada"):[];
    const seasonal=seasonalRows.length&&priorSeason.length?Math.round((sum(seasonalRows)+sum(priorSeason))/2):null;
    const base=average===null?committed:Math.max(committed,seasonal===null?average:Math.round((average+seasonal)/2));
    const estimated=Math.max(committed,base+adjustment);
    return {month:target,committed,base,adjustment,estimatedExpenses:estimated,income,
      seasonalEvidence:seasonal===null?0:2,optimistic:Math.max(committed,Math.round(estimated*0.9)),
      conservative:Math.round(estimated*1.1),remaining:income===null?null:income-estimated,
      riskNegative:income===null?null:income<estimated,coverage:average===null?"compromissos conhecidos":"estimativa pelo histórico"};
  });
  const commitmentsEnding=active.filter(i=>i.N>1&&i.mEnd>=month&&i.mEnd<month+count).map(i=>({id:i.id,description:i.desc,lastMonth:i.mEnd,monthlyReleased:Math.round(i.val*100)}));
  return {history,projection,commitmentsEnding,knowledgeUsed:knowledge.evidence(v,7),coverage:"Histórico existente e compromissos conhecidos. Sazonalidade exige dois anos correspondentes. Cenários são estimativas e não representam saldo bancário em tempo real."};
}
module.exports={project};
