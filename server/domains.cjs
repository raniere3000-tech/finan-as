const {randomUUID}=require("node:crypto");
function money(value){if(!Number.isSafeInteger(value)||value<0||value>1e12)throw Error("Use centavos inteiros positivos.");return value;}
function name(value){if(typeof value!=="string"||!value.trim()||value.length>100)throw Error("Nome inválido.");return value.trim();}
function update(v,b){
 if(!b.confirm)throw Error("Confirme a alteração.");
 switch(b.action){
 case "household":{
   if(!Array.isArray(b.members)||b.members.length>30)throw Error("Informe até 30 pessoas.");
   v.household=b.members.map(p=>({name:name(p.name),income:money(p.income),essential:money(p.essential)}));return v.household;
 }
 case "debts":{
   if(!Array.isArray(b.debts)||b.debts.length>20)throw Error("Informe até 20 dívidas.");
   const debts=b.debts.map(d=>({name:name(d.name),balance:money(d.balance),minimum:money(d.minimum),monthlyRate:d.monthlyRate}));
   for(const d of debts)if(!Number.isFinite(d.monthlyRate)||d.monthlyRate<0||d.monthlyRate>1)throw Error("Juros mensais inválidos.");
   const paid=debts.filter(d=>d.balance===0&&(v.debts||[]).some(old=>old.name===d.name&&old.balance>0));if(paid.length){v.debtOutcomes??=[];v.debtOutcomes.push(...paid.map(d=>({name:d.name,status:'paid',source:'Saldo atualizado e confirmado pelo titular',at:new Date().toISOString()})));v.debtOutcomes=v.debtOutcomes.slice(-100);}
   v.debts=debts;v.debtBudget=money(b.budget);return debts;
 }
 case "goal":{
   if(b.rev!==v.rev)throw Error("Os dados mudaram. Atualize a cópia antes de editar metas.");
   const key=name(b.name);if(["__proto__","constructor","prototype"].includes(key))throw Error("Nome reservado.");
   if(!["alta","normal","baixa"].includes(b.priority)||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(b.deadline))throw Error("Prioridade ou prazo inválido.");
   v.state.alvos||={};v.state.alvos[key]={...(v.state.alvos[key]||{}),alvo:money(b.target)/100,prazo:b.deadline,priority:b.priority,contribution:money(b.contribution)/100};
   require("./learning.cjs").record(v,{source:"corrections",agent:9,key:"goal:"+key,value:v.state.alvos[key],explicit:true,type:"estratégica"});v.rev++;return v.state.alvos[key];
 }
 case "close-period":{
   const core=require("./core.cjs"),current=core.monthIndex(new Date());
   if(!Number.isInteger(b.month)||b.month<22800||b.month>=current||!b.complete)throw Error("Confirme um período fechado e completo.");
   const snapshot=core.snapshot(v.state,b.month);
   const result={month:b.month,closed:new Date().toISOString(),limits:Object.entries(v.state.orc||{}).map(([key,value])=>({key,limit:Math.round(value*100),actual:Math.round((snapshot.limits[key]||0)*100)}))};
   v.closedPeriods=(v.closedPeriods||[]).filter(p=>p.month!==b.month);v.closedPeriods.push(result);
   require("./learning.cjs").record(v,{id:"closed:"+b.month+":"+v.rev,source:"outcomes",agent:6,key:"budget:result:"+b.month,reference:String(b.month),value:{month:b.month,limitsCount:result.limits.length,overBudgetCount:result.limits.filter(l=>l.actual>l.limit).length},type:"desempenho"});
   return result;
 }
 case "savings-plan":{
   if(!Number.isInteger(b.month)||b.month<22800||b.month>26400||!Number.isFinite(b.percent)||b.percent<0||b.percent>100)throw Error("Confira a referência e o percentual de redução.");
   const category=name(b.category);
   if(require("./knowledge.cjs").value(v,5,"protected:"+category,false))throw Error("Esta categoria está protegida.");
   const month=require("./core.cjs").monthIndex(new Date());
   const baseline=require("./core.cjs").snapshot(v.state,b.month).items.filter(i=>!i.ign&&i.cat===category&&i.tipo!=="Entrada"&&i.m<=b.month&&i.mEnd>=b.month).reduce((sum,i)=>sum+Math.round(i.val*100),0);
   const row={id:randomUUID(),category,baseline,baselineMonth:b.month,monthlyTarget:Math.round(baseline*(1-b.percent/100)),startMonth:month,created:new Date().toISOString()};
   v.savingsPlans||=[];if(v.savingsPlans.length>=100)throw Error("Limite de 100 planos de redução.");v.savingsPlans.push(row);
   require("./learning.cjs").record(v,{source:"approved",agent:5,key:"savings:plan:"+row.id,value:row,explicit:true,type:"estratégica"});return row;
 }
 case "balance":{
   const file=name(b.file),calendar=require("./calendar.cjs");
   if(!calendar.validDate(b.start)||!calendar.validDate(b.end)||b.start>b.end||!Number.isSafeInteger(b.opening)||!Number.isSafeInteger(b.closing))throw Error("Confira datas e saldos em centavos.");
   v.balanceChecks=(v.balanceChecks||[]).filter(r=>!(r.file===file&&r.start===b.start&&r.end===b.end));
   const row={file,start:b.start,end:b.end,opening:b.opening,closing:b.closing,complete:!!b.complete};
   v.balanceChecks.push(row);return row;
 }
 case "invoice":{
   if(!Number.isInteger(b.month))throw Error("Mês inválido.");
   const file=name(b.file),value=money(b.cents);
   v.invoiceTotals=(v.invoiceTotals||[]).filter(r=>r.file!==file||r.month!==b.month);
   const row={file,month:b.month,cents:value};v.invoiceTotals.push(row);return row;
 }
 case "notifications":{
   if(!Number.isInteger(b.hour)||b.hour<0||b.hour>23||!Number.isInteger(b.maxDaily)||b.maxDaily<1||b.maxDaily>100)throw Error("Horário ou limite inválido.");
   v.notificationPrefs={enabled:!!b.enabled,hour:b.hour,maxDaily:b.maxDaily};
   require("./learning.cjs").record(v,{source:"commands",agent:12,key:"notification:preferences",value:v.notificationPrefs,explicit:true});return v.notificationPrefs;
 }
 case "reminder-paid":{
   const r=(v.reminders||[]).find(r=>r.id===b.id);if(!r)throw Error("Lembrete ausente.");
   const calendar=require("./calendar.cjs");r.completedThrough=calendar.reminderDate(r,calendar.dateToday());return r;
 }
 case "audit-transfer":{
   if(b.rev!==v.rev)throw Error("Os dados mudaram. Atualize a revisão.");
   if(!Array.isArray(b.ids)||b.ids.length!==2)throw Error("Selecione duas movimentações.");
   const core=require("./core.cjs"),items=core.snapshot(v.state,core.monthIndex(new Date())).rawItems;
   const selected=b.ids.map(id=>items.find(i=>i.id===id));
   if(selected.some(i=>!i||i.ign)||selected[0].tipo===selected[1].tipo||Math.round(selected[0].val*100)!==Math.round(selected[1].val*100))throw Error("Movimentações incompatíveis.");
   for(const item of selected)v.state.edicoes[item.id]={...(v.state.edicoes[item.id]||{}),ign:true,ownTransfer:true};
   require("./learning.cjs").record(v,{source:"corrections",agent:4,key:"audit:transfer:"+randomUUID(),value:{ids:b.ids},explicit:true,type:"episódica"});v.rev++;return {confirmed:true};
 }
 default:throw Error("Operação não permitida.");
 }
}
module.exports={update,money};
