const core=require("./core.cjs"),knowledge=require("./knowledge.cjs");
const cents=n=>Math.round((n||0)*100);
function economy(v,s,m){
 const protectedCategories=knowledge.relevant(v,5).filter(k=>k.key.startsWith("protected:")&&k.value===true).map(k=>k.key.slice(10));
 const declaredProtection=require('./journey.cjs').answer(v,5,'habitos05');
 const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const protectedTerms=typeof declaredProtection==='string'?normalize(declaredProtection).split(/[,;]+/).map(s=>s.trim()).filter(s=>s.length>=3):[];
 const allowed=row=>!protectedCategories.includes(row.cat)&&!protectedTerms.some(term=>normalize([row.cat,row.sub,row.k,row.desc].join(' ')).includes(term));
 const recommendations=s.economy.ass.filter(allowed).map(row=>({
   id:"subscription:"+require("node:crypto").createHash("sha256").update(row.k).digest("hex"),context:String(m),description:"Revisar assinatura "+row.k,category:row.cat,
   baseline:cents(row.v),potentialMonthly:cents(row.v),potentialAnnual:cents(row.v)*12,evidence:row.meses
 })).filter(r=>!knowledge.rejected(v,r.id,r.context));
 for(const [kind,rows] of [["small",s.economy.peq],["increase",s.economy.subiu],["fees",s.economy.evit]])for(const row of rows.filter(allowed)){
   const baseline=cents(row.v??row.val),potential=kind==="small"?Math.round(baseline/2):kind==="increase"?Math.max(0,cents(row.d)):Math.max(0,baseline);
   if(!potential)continue;
   const id=kind+":"+require("node:crypto").createHash("sha256").update(row.cat+"|"+(row.sub||row.desc||"")).digest("hex");
   if(knowledge.rejected(v,id,String(m)))continue;
   recommendations.push({id,context:String(m),category:row.cat,description:kind==="small"?"Rever pequenos gastos em "+row.cat:kind==="increase"?"Renegociar ou rever aumento em "+row.cat:"Rever encargos: "+row.desc,baseline,potentialMonthly:potential,potentialAnnual:potential*12,evidence:row.n||1,coverage:"Oportunidades podem se sobrepor; não some os potenciais sem revisar."});
 }
 for(const r of recommendations){const row=s.economy.ass.find(row=>r.id==='subscription:'+require('node:crypto').createHash('sha256').update(row.k).digest('hex'));if(row&&require('./context-questions.cjs').subscription(v,row)?.choice==='shared'){r.description='Conferir participações antes de estimar economia: '+row.k;r.potentialMonthly=null;r.potentialAnnual=null;r.requiresReconciliation=true;}}
 const outcomes=(v.savingsOutcomes||[]).map(o=>({...o,observedChange:o.baseline-o.actual,attribution:"Variação observada. Aprovação e redução isoladas não comprovam causalidade."}));
 const reductionPlans=(v.savingsPlans||[]).map(plan=>{
   const actual=s.items.filter(i=>!i.ign&&i.cat===plan.category&&i.tipo!=="Entrada"&&i.m<=m&&i.mEnd>=m).reduce((sum,i)=>sum+cents(i.val),0);
   return {...plan,actual,withinTarget:actual<=plan.monthlyTarget,periodComplete:!!v.closedPeriods?.some(p=>p.month===m),coverage:"Compare somente períodos completos. O plano não altera lançamentos nem comprova causalidade."};
 });
 return {protectedCategories,declaredProtection:declaredProtection||null,recommendations,outcomes,reductionPlans,subscriptions:s.economy.ass.filter(allowed).map(row=>({...row,declaredScope:require('./context-questions.cjs').subscription(v,row)?.choice||null})),smallPurchases:s.economy.peq.filter(allowed),increases:s.economy.subiu.filter(allowed),
 avoidable:s.economy.evit.filter(allowed).map(i=>({description:i.desc,cents:cents(i.val)})),knowledgeUsed:knowledge.evidence(v,5)};
}
function goals(v,s,m){
 const essentials=s.budget.v.nec||0;
 const goals=Object.entries(v.state.alvos||{}).map(([name,g])=>{
   const memory=knowledge.value(v,9,"goal:"+name,{});
   const target=cents(g.alvo),saved=s.holdings.filter(i=>i.goal===name).reduce((a,i)=>a+cents(i.val),0);
   const remaining=Math.max(0,target-saved),deadline=g.prazo;
   const months=deadline?Number(deadline.slice(0,4))*12+Number(deadline.slice(5,7))-1-m:null;
   const contribution=cents(g.contribution||0);
   const margin=Math.max(0,cents(s.budget.base)-s.items.filter(i=>!i.ign&&i.tipo!=="Entrada"&&i.m<=m&&i.mEnd>=m).reduce((a,i)=>a+cents(i.val),0));
   return {name,target,saved,remaining,deadline:deadline||null,priority:memory.priority||g.priority||"normal",
     availableMonthlyMargin:margin,contributionWithinKnownIncome:contribution<=margin,monthlyContribution:months===null?null:Math.ceil(remaining/Math.max(1,months)),overdue:months!==null&&months<0&&remaining>0,
     estimatedMonths:contribution?Math.ceil(remaining/contribution):null,acceleratedMonths:contribution?Math.ceil(remaining/(contribution*1.1)):null};
 }).sort((a,b)=>({alta:0,normal:1,baixa:2}[a.priority]??1)-({alta:0,normal:1,baixa:2}[b.priority]??1));
 let available=goals[0]?.availableMonthlyMargin||0;
 for(const goal of goals){
   const matched=s.items.filter(i=>!i.ign&&i.sub===goal.name&&i.tipo!=="Entrada"&&i.m<m&&(v.closedPeriods||[]).some(p=>p.month===i.m));
   const months=[...new Set(matched.map(i=>i.m))];
   goal.observedContribution=months.length?Math.round(matched.reduce((sum,i)=>sum+cents(i.val),0)/months.length):null;
   const intention=require('./context-questions.cjs').goal(v,goal.name,v.state.alvos[goal.name]);goal.planningStatus=intention?.choice==='review'?'revisar por solicitação do titular':'planejamento ativo';goal.allocatedContribution=intention?.choice==='review'?0:Math.min(available,goal.monthlyContribution??goal.remaining);available-=goal.allocatedContribution;
   goal.allocationRequiresConfirmation=true;
 }
 const declared=knowledge.value(v,9,"goal:reserve-months",6);
 const reserveMonths=Number.isInteger(declared)&&declared>=1&&declared<=60?declared:6;
 return {goals,declaredGoalPlan:v.state.journey?.consent.learning?require('../src/journey.js').execute(structuredClone(v.state),'life-goal-discovery'):null,emergencyReserve:{monthlyEssentials:cents(essentials),months:reserveMonths,target:cents(essentials)*reserveMonths,source:"Necessidades do mês selecionado e prazo declarado ou padrão de seis meses."},knowledgeUsed:knowledge.evidence(v,9)};
}
function planning(v,s,m){
 const households=(v.household||[]).map(p=>({name:p.name,income:p.income,essential:p.essential}));
 const profile=knowledge.value(v,6,"profile:observed-income",null);
 const history=Object.entries(profile?.monthlyIncome||{}).filter(([month])=>Number(month)<m).sort((a,b)=>Number(b[0])-Number(a[0])).slice(0,3);
 const learnedIncome=history.length===3?Math.round(history.reduce((sum,[,value])=>sum+value,0)/3):0;
 const declaredIncome=require('./journey.cjs').answer(v,6,'renda01');
 const income=cents(s.budget.base)||learnedIncome||(Number.isSafeInteger(declaredIncome)?declaredIncome:0),expenses=s.items.filter(i=>!i.ign&&i.tipo!=="Entrada"&&i.m<=m&&i.mEnd>=m).reduce((sum,i)=>sum+cents(i.val),0);
 let debtPlan=null;
 if(v.debts?.length){try{debtPlan=require("./simulations.cjs").debtComparison({debts:v.debts,budget:v.debtBudget||0});}catch(e){debtPlan={message:e.message};}}
 const recent=[1,2,3].map(n=>core.snapshot(v.state,m-n));
 const categoryNames=[...new Set(recent.flatMap(row=>Object.keys(row.limits)))];
 const suggestedLimits=categoryNames.map(key=>({key,monthlyCents:Math.round(recent.reduce((sum,row)=>sum+cents(row.limits[key]),0)/3),coverage:"Média dos três meses anteriores disponíveis; confirme cobertura antes de aplicar."}));
 const adjustments=(v.closedPeriods||[]).flatMap(p=>p.limits.filter(l=>l.actual>l.limit).map(l=>({month:p.month,key:l.key,declaredLimit:l.limit,observed:l.actual,proposed:Math.round(l.actual*1.05),requiresConfirmation:true})));
 const today=require("./calendar.cjs").dateToday(),current=Number(today.slice(0,4))*12+Number(today.slice(5,7))-1;
 const days=new Date(Math.floor(m/12),m%12+1,0).getDate()-(m===current?Number(today.slice(-2))-1:0);
 return {base:income,incomeSource:cents(s.budget.base)?"Orçamento e lançamentos":learnedIncome?"Histórico observado":Number.isSafeInteger(declaredIncome)?"Renda declarada autorizada":"Sem renda informada",remaining:income-expenses,dailyLimit:Math.max(0,Math.floor((income-expenses)/days)),zeroBased:income===expenses,groups:Object.fromEntries(Object.entries(s.budget.v).map(([k,n])=>[k,cents(n)])),
 adherence:(v.closedPeriods||[]).map(p=>({month:p.month,overBudget:p.limits.filter(l=>l.actual>l.limit),covered:p.limits.length})),percentages:s.budget.P,limits:v.state.orc||{},household:households,householdRemaining:households.reduce((sum,p)=>sum+p.income-p.essential,0),debtPlan,
 suggestedLimits,adjustments,scenarios:[-0.2,0,0.2].map(change=>({income:Math.round(income*(1+change)),remaining:Math.round(income*(1+change))-expenses})),knowledgeUsed:knowledge.evidence(v,6)};
}
function saveOutcome(v,input){
 if(!input.confirm||!input.complete||!Number.isInteger(input.month)||input.month>=core.monthIndex(new Date())||!Number.isSafeInteger(input.actual)||input.actual<0)throw Error("Confirme um período fechado, cobertura completa e valor em centavos.");
 const baseline=(v.recommendations||[]).find(r=>r.id===input.reference&&r.context===String(input.baselineMonth));
 if(!baseline||input.month<=Number(baseline.context))throw Error("A recomendação de referência está ausente ou foi rejeitada.");
 v.savingsOutcomes||=[];
 const id=input.reference+":"+input.month;
 const row={id,reference:input.reference,month:input.month,baseline:baseline.baseline,actual:input.actual,complete:true};
 v.savingsOutcomes=v.savingsOutcomes.filter(o=>o.id!==id);v.savingsOutcomes.push(row);
 require("./learning.cjs").record(v,{id:"savings:"+id+":"+input.actual,source:"outcomes",agent:5,key:"savings:"+id,value:row,type:"desempenho"});
 return row;
}
function compareServices(input){
 if(!Array.isArray(input.offers)||input.offers.length<2||input.offers.length>20)throw Error("Compare de 2 a 20 serviços ou seguros.");
 const offers=input.offers.map(o=>{
   for(const key of ["monthly","setup","deductible"])if(!Number.isSafeInteger(o[key]||0)||(o[key]||0)<0||(o[key]||0)>1e12)throw Error("Informe custos em centavos.");
   if(typeof o.provider!=="string"||!o.provider.trim()||o.provider.length>100||typeof o.coverage!=="string"||o.coverage.length>1000)throw Error("Informe fornecedor e cobertura declarada.");
   return {provider:o.provider,coverage:o.coverage,monthly:o.monthly||0,deductible:o.deductible||0,annual:(o.monthly||0)*12+(o.setup||0)};
 }).sort((a,b)=>a.annual-b.annual);
 return {offers,annualDifference:offers.at(-1).annual-offers[0].annual,coverage:"Custos e coberturas informados. Franquias são comparadas separadamente. Menor preço não comprova equivalência de cobertura; confirme com o fornecedor antes de contratar ou cancelar."};
}
module.exports={economy,planning,goals,saveOutcome,compareServices};
