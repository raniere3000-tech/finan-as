const bindings={
  "financial-orchestrator":["coordinator","answer"],"agent-task-router":["coordinator","interpret"],"financial-memory":["knowledge","relevant"],"decision-learning":["learning","record"],"privacy-guard":["ai","route"],
  "google-drive-monitor":["drive","sync"],"brazilian-bank-parser":["core","parseRows"],"transaction-normalizer":["import-mapping","apply"],
  "merchant-recognition":["core","merchant"],"category-learning":["operations","applyLearnedRule"],"transfer-detection":["engine","analyze"],"budget-50-30-20":["simulations","budget"],
  "duplicate-detection":["engine","analyze"],"refund-reconciliation":["agent-skills","refunds"],"financial-anomaly-detection":["engine","analyze"],"financial-integrity-check":["audit","checks"],
  "savings-simulator":["simulations","savings"],"essential-expense-protection":["knowledge","relevant"],"household-budget":["insights","planning"],"daily-spending-limit":["insights","planning"],"income-scenario-planning":["insights","planning"],
  "installment-forecast":["forecast","project"],"scenario-simulator":["forecast","project"],"forecast-validation":["operations","observe"],
  "portfolio-analysis-br":["engine","analyze"],"fixed-income-analysis-br":["investments","fixedIncome"],"investment-tax-br":["investments","fixedIncome"],"compound-interest":["simulations","compound"],"portfolio-risk-analysis":["engine","analyze"],"benchmark-comparison":["investments","returns"],
  "goal-prioritization":["insights","goals"],"goal-progress-tracker":["insights","goals"],"purchase-planning":["simulations","purchase"],
  "price-comparison":["prices","compare"],"price-history-tracker":["market","record"],"total-cost-of-ownership":["prices","compare"],"purchase-affordability":["agent-skills","affordability"],"promotion-monitor":["market","watch"],
  "weekly-financial-report":["reports","report"],"financial-calendar":["calendar","alerts"],"recurring-bill-detector":["patterns","recurring"],"payment-reminder":["calendar","saveReminder"],"subscription-price-hike":["agent-skills","priceHikes"],"spending-pace":["agent-skills","spendingPace"],"notification-manager":["calendar","deliver"],"data-freshness-monitor":["calendar","alerts"]
};
const agents=[
 ["financial-orchestrator","agent-task-router","financial-memory","decision-learning","privacy-guard"],
 ["google-drive-monitor","brazilian-bank-parser","transaction-normalizer"],
 ["merchant-recognition","category-learning","transfer-detection","budget-50-30-20"],
 ["duplicate-detection","refund-reconciliation","financial-anomaly-detection","financial-integrity-check"],
 ["savings-simulator","essential-expense-protection","subscription-price-hike"],
 ["budget-50-30-20","household-budget","daily-spending-limit","income-scenario-planning","spending-pace"],
 ["installment-forecast","scenario-simulator","forecast-validation"],
 ["portfolio-analysis-br","fixed-income-analysis-br","investment-tax-br","compound-interest","portfolio-risk-analysis","benchmark-comparison"],
 ["goal-prioritization","goal-progress-tracker","purchase-planning"],
 ["price-comparison","price-history-tracker","total-cost-of-ownership","purchase-affordability","promotion-monitor"],
 ["weekly-financial-report"],
 ["financial-calendar","recurring-bill-detector","payment-reminder","notification-manager","data-freshness-monitor"]
];
const equivalents=[
 ["skill-creator"],["import-transactions","pdf","xlsx"],["smart-categorize","smart-split"],["spending-review","month-end-close"],
 ["subscription-audit","expense-optimizer","lifestyle-creep","insurance-audit"],["zero-based-budget","debt-payoff"],
 ["cash-flow-forecast","seasonal-patterns","runway-calculator"],["net-worth"],["financial-goals","emergency-fund"],["agent-browser"],
 ["monthly-digest","custom-report","year-end-summary","pdf","xlsx"],["invoice-aging"]
];
Object.assign(bindings,{
 "skill-creator":["operations","previewCustom"],"import-transactions":["import","inWorker"],pdf:["import","inWorker"],xlsx:["import","inWorker"],
 "smart-categorize":["engine","analyze"],"smart-split":["core","snapshot"],"spending-review":["audit","checks"],"month-end-close":["domains","update"],
 "subscription-audit":["insights","economy"],"expense-optimizer":["insights","economy"],"lifestyle-creep":["insights","economy"],"insurance-audit":["insights","compareServices"],
 "zero-based-budget":["simulations","budget"],"debt-payoff":["simulations","debtComparison"],"cash-flow-forecast":["forecast","project"],"seasonal-patterns":["patterns","recurring"],"runway-calculator":["forecast","project"],
 "net-worth":["engine","analyze"],"financial-goals":["insights","goals"],"emergency-fund":["insights","goals"],"agent-browser":["prices","research"],
 "monthly-digest":["reports","report"],"custom-report":["reports","report"],"year-end-summary":["reports","report"],"invoice-aging":["calendar","alerts"]
});
function pathFor(agent,name){if(Object.hasOwn(require("../src/journey.js").skillAgents,name))return ["journey",name];return agent===11&&["pdf","xlsx"].includes(name)?["reports","report"]:bindings[name];}
function assigned(agent){return [...(agents[agent-1]||[]),...(equivalents[agent-1]||[])].map(name=>{const [module,fn]=pathFor(agent,name);return {name,implementation:"local",entryPoint:"server/"+module+".cjs#"+fn};});}
function resolve(name,agent){const path=pathFor(agent,name);if(!path)throw Error("Skill desconhecida.");const fn=require("./"+path[0]+".cjs")[path[1]];if(typeof fn!=="function")throw Error("Implementação da skill ausente.");return fn;}
async function execute(agent,name,{vault:v,month,input={},bytes,fileName,store,signal,format="html"}={}){
 if(Object.hasOwn(require("../src/journey.js").skillAgents,name))return require("./journey.cjs").execute(v,name,input,agent);
 if(!assigned(agent).some(s=>s.name===name))throw Error("Atribuição não permitida.");
 const core=require("./core.cjs"),snapshot=()=>core.snapshot(v.state,month);
 if(name==="financial-orchestrator")return require("./coordinator.cjs").answer(v,input.text,month,false);
 if(name==="agent-task-router")return require("./coordinator.cjs").interpret(v,input.text,month);
 if(name==="skill-creator")return require("./operations.cjs").previewCustom(v,input);
 if(["import-transactions","pdf","xlsx"].includes(name)&&agent===2)return require("./import.cjs").inWorker(bytes,fileName,signal||new AbortController().signal);
 if(name==="google-drive-monitor")return require("./drive.cjs").sync(store,signal||new AbortController().signal);
 if(name==="brazilian-bank-parser")return snapshot();
 if(name==="transaction-normalizer")return require("./import-mapping.cjs").apply(input.file,input.mapping);
 if(name==="merchant-recognition")return core.merchant(input.description);
 if(name==="category-learning")return require("./operations.cjs").applyLearnedRule(v,input.id,false);
 if(name==="financial-memory")return require("./knowledge.cjs").relevant(v,agent);
 if(name==="decision-learning")return require("./learning.cjs").record(v,input);
 if(name==="privacy-guard")return require("./ai.cjs").route(store,input.text);
 if(name==="smart-split")return snapshot().items;
 if(name==="essential-expense-protection")return require("./knowledge.cjs").relevant(v,5).filter(k=>k.key.startsWith("protected:"));
 if(name==="budget-50-30-20")return require("./engine.cjs").analyze(v,6,month);
 if(name==="zero-based-budget")return require("./simulations.cjs").budget(input);
 if(name==="debt-payoff")return require("./simulations.cjs").debtComparison(input);
 if(name==="savings-simulator")return require("./simulations.cjs").run("savings",input);
 if(name==="insurance-audit")return require("./insights.cjs").compareServices(input);
 if(["fixed-income-analysis-br","investment-tax-br"].includes(name))return require("./investments.cjs").fixedIncome(input);
 if(name==="compound-interest")return require("./simulations.cjs").compound(input);
 if(name==="benchmark-comparison")return require("./investments.cjs").returns(input);
 if(name==="purchase-planning")return require("./simulations.cjs").purchase(input);
 if(name==="forecast-validation")return require("./operations.cjs").observe(v,input.id,input.actual,input.complete);
 if(["cash-flow-forecast","installment-forecast","runway-calculator","scenario-simulator"].includes(name))return require("./forecast.cjs").project(v,month,input.count||12,input);
 if(name==="seasonal-patterns")return require("./patterns.cjs").recurring(snapshot().items,month);
 if(name==="agent-browser")return require("./prices.cjs").research(input.product,signal);
 if(["price-comparison","total-cost-of-ownership"].includes(name))return require("./prices.cjs").compare(input.offers);
 const S=require("./agent-skills.cjs"),mes=Number.isInteger(month)?month:core.monthIndex(new Date());
 if(name==="subscription-price-hike")return S.priceHikes(snapshot().items,mes,core.merchant);
 if(name==="spending-pace")return S.spendingPace(snapshot().items,mes,input.today?new Date(input.today):new Date());
 if(name==="refund-reconciliation")return S.refunds(snapshot().items);
 if(name==="recurring-bill-detector")return require("./patterns.cjs").recurring(snapshot().items,mes);
 if(name==="purchase-affordability"){const ofertas=(input.result?.offers||[]).map(o=>o.cents).filter(Number.isFinite),preco=input.priceCents??(ofertas.length?Math.min(...ofertas):undefined);const out=S.affordability(snapshot().items,mes,{priceCents:preco,installments:input.installments});if(input.result)out.recorded=require("./market.cjs").record(v,input.result);return out;}
 if(name==="price-history-tracker")return require("./market.cjs").record(v,input.result);
 if(name==="promotion-monitor")return require("./market.cjs").watch(v,input);
 if(name==="payment-reminder")return require("./calendar.cjs").saveReminder(v,input);
 if(name==="notification-manager")return require("./calendar.cjs").deliver(v);
 if(agent===11)return require("./reports.cjs").report(v,month,name==="xlsx"?"xlsx":format,name==="year-end-summary"?"year":name==="custom-report"?"custom":name==="weekly-financial-report"?"week":"month",input.start,input);
 return require("./engine.cjs").analyze(v,agent,month);
}
const learningBindings={
 "continuous-learning":["learning","consolidate"],"persistent-memory":["store","openStore"],
 "episodic-memory":["learning","record"],"semantic-memory":["learning","consolidate"],
 "user-preference-learning":["learning","record"],"behavior-pattern-learning":["learning","consolidate"],
 "financial-profile-learning":["learning","consolidate"],"feedback-learning":["learning","record"],
 "correction-learning":["operations","changeState"],"decision-history":["learning","record"],
 "recommendation-evaluation":["insights","saveOutcome"],"forecast-calibration":["operations","observe"],
 "agent-performance-tracking":["engine","createEngine"],"knowledge-sharing":["knowledge","relevant"],
 "confidence-scoring":["learning","consolidate"],"knowledge-conflict-resolution":["learning","change"],
 "memory-consolidation":["learning","consolidate"],"knowledge-versioning":["learning","change"],
 "memory-privacy-guard":["ai","route"],"learning-rollback":["learning","change"]
};
function learningSkills(){return Object.entries(learningBindings).map(([name,[module,fn]])=>({name,entryPoint:"server/"+module+".cjs#"+fn}));}
module.exports={assigned,resolve,execute,learningSkills};
