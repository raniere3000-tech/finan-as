function integer(value, name, max = 1e12) {
  if (!Number.isSafeInteger(value) || value < 0 || value > max) throw Error(name + " inválido.");
  return value;
}
function rate(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) throw Error("Use uma taxa mensal entre 0 e 1.");
  return value;
}
function compound(input) {
  const principal = integer(input.principal, "Valor inicial");
  const contribution = integer(input.contribution || 0, "Aporte mensal");
  const months = integer(input.months, "Prazo", 1200);
  const monthlyRate = rate(input.monthlyRate);
  const inflation = rate(input.monthlyInflation || 0);
  let balance = principal;
  for (let month = 0; month < months; month++) {
    balance = Math.round(balance * (1 + monthlyRate)) + contribution;
    if (!Number.isSafeInteger(balance) || balance > 1e14) throw Error("A simulação excedeu o limite de valores.");
  }
  const invested = principal + contribution * months;
  return {
    months, invested, total: balance, interest: balance - invested,
    realValue: Math.round(balance / (1 + inflation) ** months),
    assumptions: "Taxas mensais constantes informadas pelo usuário. Aportes no fim de cada mês. Valores antes de impostos e taxas."
  };
}
function payoff(input, method) {
  if (!Array.isArray(input.debts) || !input.debts.length || input.debts.length > 20) throw Error("Informe de 1 a 20 dívidas.");
  const budget = integer(input.budget, "Pagamento mensal");
  if (!budget) throw Error("Informe um pagamento mensal positivo.");
  const debts = input.debts.map((d, index) => ({
    name: String(d.name || "Dívida " + (index + 1)).slice(0,80),
    balance: integer(d.balance, "Saldo"), monthlyRate: rate(d.monthlyRate),
    minimum: integer(d.minimum || 0, "Pagamento mínimo")
  }));
  const initial = debts.reduce((sum,d)=>sum+d.balance,0);
  if (!Number.isSafeInteger(initial)) throw Error("Saldo total excede o limite.");
  let interest = 0;
  const timeline = [];
  for (let month = 1; month <= 1200 && debts.some(d=>d.balance>0); month++) {
    let remaining = budget;
    for (const debt of debts) {
      const charge = Math.round(debt.balance * debt.monthlyRate);
      debt.balance += charge;
      interest += charge;
      if (!Number.isSafeInteger(debt.balance) || debt.balance > 1e14) throw Error("Saldo projetado excedeu o limite.");
    }
    const required = debts.reduce((sum,d)=>sum+Math.min(d.minimum,d.balance),0);
    if (required > budget) throw Error("O orçamento mensal não cobre os pagamentos mínimos.");
    for (const debt of debts) {
      const payment = Math.min(debt.minimum, debt.balance);
      debt.balance -= payment;
      remaining -= payment;
    }
    const ordered = [...debts].sort(method === "avalanche" ? (a,b)=>b.monthlyRate-a.monthlyRate || a.balance-b.balance : (a,b)=>a.balance-b.balance);
    for (const debt of ordered) {
      const payment = Math.min(debt.balance, remaining);
      debt.balance -= payment;
      remaining -= payment;
    }
    const balance = debts.reduce((sum,d)=>sum+d.balance,0);
    timeline.push({month,balance,paid:budget-remaining});
  }
  const balance = debts.reduce((sum,d)=>sum+d.balance,0);
  return {method,months:timeline.length,interest,totalPaid:initial+interest-balance,remaining:balance,complete:balance===0,timeline};
}
function debtComparison(input) {
  return {
    snowball: payoff(input,"snowball"),
    avalanche: payoff(input,"avalanche"),
    assumptions: "Juros mensais constantes e pagamentos no fim de cada mês. Não inclui renegociação, multas futuras ou tarifas."
  };
}
function purchase(input) {
  const cash = integer(input.cash, "Preço à vista");
  const count = integer(input.count, "Parcelas", 1200);
  if (!count) throw Error("Informe ao menos uma parcela.");
  const installment = integer(input.installment, "Valor da parcela");
  const shipping = integer(input.shipping || 0, "Frete");
  const fees = integer(input.fees || 0, "Taxas");
  const discountRate = rate(input.monthlyRate || 0);
  const presentValue = Array.from({length:count},(_,index)=>installment/(1+discountRate)**(index+1)).reduce((sum,value)=>sum+value,0);
  return {cash:cash+shipping+fees,total:installment*count+shipping+fees,presentValue:Math.round(presentValue)+shipping+fees,difference:installment*count-cash,assumptions:"Parcelas iguais no fim de cada mês. Taxa de comparação informada pelo usuário."};
}
function budget(input) {
  const income = integer(input.income,"Renda");
  const essentials = integer(input.essentials,"Despesas essenciais");
  const wishes = integer(input.wishes,"Desejos");
  const savings = integer(input.savings,"Poupança e dívidas");
  const remaining = income-essentials-wishes-savings;
  const days = integer(input.days ?? 30,"Dias",366);
  if (!days) throw Error("O período precisa ter ao menos um dia.");
  return {income,remaining,dailyLimit:Math.max(0,Math.floor(remaining/days)),zeroBased:remaining===0,targets:{essentials:Math.round(income*0.5),wishes:Math.round(income*0.3),savings:Math.round(income*0.2)}};
}
function savings(input){
 if(!Number.isSafeInteger(input.monthly)||input.monthly<0||!Number.isFinite(input.percent)||input.percent<0||input.percent>100)throw Error("Informe valor e redução entre 0 e 100%.");
 const saved=input.protected?0:Math.round(input.monthly*input.percent/100);
 return {monthlySaving:saved,annualSaving:saved*12,remaining:input.monthly-saved,coverage:"Simulação. A economia efetiva exige observar resultados de período completo."};
}
function run(kind,input) {
  const handlers={services:require("./insights.cjs").compareServices,savings,variableTax:require("./investments.cjs").variableIncome,investmentTax:require("./investments.cjs").fixedIncome,investmentReturn:require("./investments.cjs").returns,compound,debt:debtComparison,purchase,budget,prices:require("./prices.cjs").compare};
  if (!Object.hasOwn(handlers,kind)) throw Error("Simulação não permitida.");
  return handlers[kind](input);
}
module.exports={savings,run,compound,debtComparison,purchase,budget};
