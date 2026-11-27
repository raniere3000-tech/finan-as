const test=require("node:test");
const assert=require("node:assert/strict");
const calendar=require("../server/calendar.cjs");
const {initial}=require("../server/engine.cjs");
test("Vencimento em dia 31 respeita fevereiro e troca de ano",()=>{
 assert.equal(calendar.dueDate(31,"2026-02-01"),"2026-02-28");
 assert.equal(calendar.dueDate(5,"2026-12-20"),"2027-01-05");
 assert.equal(calendar.validDate("2026-02-31"),false);
});
test("Calendário deduplica alertas e mantém lembretes atrasados visíveis",()=>{
 const v=initial();v.state.cartoes={"Fictício|":{venc:5,fech:1}};
 calendar.saveReminder(v,{title:"Conta fictícia",date:"2026-02-01",monthly:false});
 const alerts=calendar.alerts(v,"2026-02-02");
 assert(alerts.some(a=>a.message==="Conta fictícia"&&a.priority==="alta"));
 assert(alerts.some(a=>a.message.startsWith("Vencimento")));
 assert.equal(new Set(alerts.map(a=>a.id)).size,alerts.length);
 assert.deepEqual(calendar.alerts(v,"2026-02-02"),alerts);
});
test("Política de recursos reduz concorrência e adia trabalho pesado sob pressão",()=>{
 const policy=require("../server/resources.cjs").policy;
 assert.equal(policy({economic:false,concurrency:2},{rendering:false,pressure:false}).concurrency,2);
 assert.equal(policy({economic:false,concurrency:2},{rendering:true,pressure:false}).concurrency,1);
 const low=policy({economic:false,concurrency:2},{rendering:false,pressure:true});
 assert.equal(low.deferHeavy,true);assert.equal(low.learningDeferred,true);
});
test("Vencimento de investimento usa a data declarada",()=>{
 const v=initial();v.state.invest=[{id:"fiction",nome:"Aplicação fictícia",v:{},maturity:"2026-02-04",liquidityDays:2,declaredRisk:"baixo"}];
 assert(calendar.alerts(v,"2026-02-02").some(a=>a.id==="investment:fiction:2026-02-04"));
});
