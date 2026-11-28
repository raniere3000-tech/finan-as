const core=require("./core.cjs");
const knowledge=require("./knowledge.cjs");
const sum=items=>items.reduce((s,i)=>s+Math.round(i.val*100),0);
function project(v,month,count=12,options={}){
  if(!Number.isInteger(month)||!Number.isInteger(count)||count<1||count>120)throw Error("Informe mês e horizonte de 1 a 120 meses.");
  const declared=knowledge.value(v,7,"profile:declaredIncome",null);
  if(options.declaredIncome===undefined&&(!declared?.journey||v.state.journey?.consent.learning)&&Number.isSafeInteger(declared?.cents))options={...options,declaredIncome:declared.cents};
  const incomeDelta=options.incomeDelta||0,openingBalance=options.openingBalance??null,purchase=options.purchase||null;
  if(!Number.isSafeInteger(incomeDelta)||(openingBalance!==null&&!Number.isSafeInteger(openingBalance)))throw Error("Cenários usam centavos inteiros.");
  if(purchase&&(!Number.isSafeInteger(purchase.installment)||purchase.installment<0||!Number.isInteger(purchase.count)||purchase.count<1||purchase.count>120))throw Error("Informe a parcela e o prazo de compra.");
  const s=core.snapshot(v.state,month);
  const active=s.items.filter(i=>!i.ign&&!i.sharingSettlement);
  const sharing=require("./sharing.cjs").projections(v,month,count);
  const at=m=>active.filter(i=>i.m<=m&&i.mEnd>=m);
  const history=[month-3,month-2,month-1].map(m=>{
    const rows=at(m);
    return {month:m,count:rows.length,expenses:sum(rows.filter(i=>i.tipo!=="Entrada")),variable:sum(rows.filter(i=>i.tipo!=="Entrada"&&i.N<=1&&!i.sharingOriginal)),income:sum(rows.filter(i=>i.tipo==="Entrada"))};
  });
  const covered=history.every(row=>row.count>0);
  const average=covered?Math.round(history.reduce((s,r)=>s+r.variable,0)/3):null;
  const income=covered&&history.some(r=>r.income>0)?Math.round(history.reduce((s,r)=>s+r.income,0)/3):null;
  const parameter=knowledge.value(v,7,"forecast:adjustment",null);
  const learnedAdjustment=parameter&&Number.isSafeInteger(parameter.cents)?parameter.cents:0;
  const patterns=knowledge.relevant(v,7).filter(k=>k.key.startsWith("recurrence:")).map(k=>k.value).filter(p=>Number.isSafeInteger(p.averageCents)&&p.lastMonth<=month);
  let running=openingBalance;
  const projection=Array.from({length:count},(_,n)=>{
    const target=month+n+1;
    const adjustment=v.scope==="family"?0:!parameter?.validAfter||target>=parameter.validAfter?learnedAdjustment:0;
    const committed=sum(at(target).filter(i=>i.tipo!=="Entrada"));
    const installments=sum(at(target).filter(i=>i.tipo!=="Entrada"&&i.N>1&&!i.sharingOriginal));
    const yearAgo=target-12;
    const seasonalRows=yearAgo<month?at(yearAgo).filter(i=>i.tipo!=="Entrada"&&i.N<=1&&!i.sharingOriginal):[];
    const priorSeason=target-24<month?at(target-24).filter(i=>i.tipo!=="Entrada"&&i.N<=1&&!i.sharingOriginal):[];
    const seasonal=seasonalRows.length&&priorSeason.length?Math.round((sum(seasonalRows)+sum(priorSeason))/2):null;
    const learnedRecurring=patterns.reduce((sum,p)=>sum+(p.frequency==="monthly"&&month-p.lastMonth<=2?p.averageCents:p.frequency==="annual"?p.seasonal?.[target%12]?.cents||0:0),0);
    const shared=sharing[n]||{gross:0,expectedRecoveries:0,expectedPayables:0,alreadyReceivedForCycle:0};
    const base=v.scope==="family"?committed:Math.max(committed,(seasonal??average??0)+installments+shared.gross,learnedRecurring+installments);
    const newInstallment=purchase&&n<purchase.count?purchase.installment:0;
    const estimated=Math.max(committed,base+adjustment)+newInstallment;
    const scenarioIncome=income===null?(options.declaredIncome??null):income;
    if(scenarioIncome!==null&&(!Number.isSafeInteger(scenarioIncome)||scenarioIncome<0))throw Error("Renda declarada inválida.");
    const effectiveIncome=scenarioIncome===null?null:scenarioIncome+incomeDelta;
    const remaining=effectiveIncome===null?null:effectiveIncome-estimated;
    if(running!==null&&remaining!==null)running+=remaining;
    else running=null;
    return {month:target,committed,base,adjustment,estimatedExpenses:estimated,income:effectiveIncome,expectedRecoveries:shared.expectedRecoveries,expectedPayables:shared.expectedPayables,alreadyReceivedForCycle:shared.alreadyReceivedForCycle,remainingWithExpected:effectiveIncome===null?null:effectiveIncome-estimated+shared.expectedRecoveries-shared.expectedPayables,newInstallment,learnedRecurring,projectedBalance:running,
      seasonalEvidence:seasonal===null?0:2,optimistic:Math.max(committed,Math.round(estimated*0.9)),
      conservative:Math.round(estimated*1.1),remaining,
      riskNegative:running===null?(remaining===null?null:remaining<0):running<0,coverage:average===null?"compromissos conhecidos":"estimativa pelo histórico"};
  });
  const commitmentsEnding=active.filter(i=>i.N>1&&i.mEnd>=month&&i.mEnd<month+count).map(i=>({id:i.id,description:i.desc,lastMonth:i.mEnd,monthlyReleased:Math.round(i.val*100)}));
  return {history,projection,commitmentsEnding,runwayMonths:openingBalance===null?null:projection.findIndex(row=>row.projectedBalance!==null&&row.projectedBalance<0)===-1?null:projection.findIndex(row=>row.projectedBalance<0),scenario:!!purchase||!!incomeDelta||openingBalance!==null,knowledgeUsed:knowledge.evidence(v,7),coverage:"Histórico existente e compromissos conhecidos. Sazonalidade exige dois anos correspondentes. Cenários são estimativas e não representam saldo bancário em tempo real."};
}
module.exports={project};
