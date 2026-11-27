const test=require("node:test");
const assert=require("node:assert/strict");
const sim=require("../server/simulations.cjs");
test("Juros compostos e inflação usam taxas declaradas e aportes no fim do mês",()=>{
 const result=sim.compound({principal:10000,contribution:1000,months:2,monthlyRate:0.01,monthlyInflation:0});
 assert.equal(result.total,12211);assert.equal(result.invested,12000);assert.equal(result.interest,211);
 assert.equal(result.realValue,12211);
 assert.throws(()=>sim.compound({principal:100,months:1,monthlyRate:-1}));
});
test("Quitação compara métodos, respeita pagamentos mínimos e informa insuficiência",()=>{
 const input={budget:2000,debts:[{name:"A",balance:5000,monthlyRate:0.05,minimum:500},{name:"B",balance:2000,monthlyRate:0.01,minimum:300}]};
 const result=sim.debtComparison(input);
 assert.equal(result.avalanche.complete,true);assert.equal(result.snowball.complete,true);
 assert(result.avalanche.interest<=result.snowball.interest);
 assert.equal(result.avalanche.totalPaid,7000+result.avalanche.interest);
 assert.throws(()=>sim.debtComparison({...input,budget:100}),/mínimos/);
});
test("Comparação de compra e orçamento permanecem simulações sem alterar dados",()=>{
 const purchase=sim.purchase({cash:9000,count:10,installment:1000,monthlyRate:0});
 assert.equal(purchase.total,10000);assert.equal(purchase.difference,1000);assert.equal(purchase.presentValue,10000);
 const budget=sim.budget({income:10000,essentials:5000,wishes:3000,savings:2000});
 assert.equal(budget.zeroBased,true);assert.equal(budget.remaining,0);
 assert.throws(()=>sim.run("__proto__",{}));
});
