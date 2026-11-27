const bindings={
  "financial-orchestrator":["coordinator","answer"],"agent-task-router":["coordinator","interpret"],"financial-memory":["knowledge","relevant"],"decision-learning":["learning","record"],"privacy-guard":["ai","route"],
  "google-drive-monitor":["drive","sync"],"brazilian-bank-parser":["core","parseRows"],"transaction-normalizer":["import-mapping","apply"],
  "merchant-recognition":["core","merchant"],"category-learning":["operations","applyLearnedRule"],"transfer-detection":["engine","analyze"],"budget-50-30-20":["simulations","budget"],
  "duplicate-detection":["engine","analyze"],"refund-reconciliation":["core","snapshot"],"financial-anomaly-detection":["engine","analyze"],"financial-integrity-check":["audit","checks"],
  "savings-simulator":["insights","economy"],"essential-expense-protection":["knowledge","relevant"],"household-budget":["insights","planning"],"daily-spending-limit":["insights","planning"],"income-scenario-planning":["insights","planning"],
  "installment-forecast":["forecast","project"],"scenario-simulator":["simulations","run"],"forecast-validation":["operations","observe"],
  "portfolio-analysis-br":["engine","analyze"],"fixed-income-analysis-br":["investments","fixedIncome"],"investment-tax-br":["investments","fixedIncome"],"compound-interest":["simulations","compound"],"portfolio-risk-analysis":["engine","analyze"],"benchmark-comparison":["investments","returns"],
  "goal-prioritization":["insights","goals"],"goal-progress-tracker":["insights","goals"],"purchase-planning":["simulations","purchase"],
  "price-comparison":["prices","compare"],"price-history-tracker":["market","record"],"total-cost-of-ownership":["prices","compare"],"purchase-affordability":["market","record"],"promotion-monitor":["market","watch"],
  "weekly-financial-report":["reports","report"],"financial-calendar":["calendar","alerts"],"recurring-bill-detector":["core","snapshot"],"payment-reminder":["calendar","saveReminder"],"notification-manager":["calendar","deliver"],"data-freshness-monitor":["calendar","alerts"]
};
const agents=[
 ["financial-orchestrator","agent-task-router","financial-memory","decision-learning","privacy-guard"],
 ["google-drive-monitor","brazilian-bank-parser","transaction-normalizer"],
 ["merchant-recognition","category-learning","transfer-detection","budget-50-30-20"],
 ["duplicate-detection","refund-reconciliation","financial-anomaly-detection","financial-integrity-check"],
 ["savings-simulator","essential-expense-protection"],
 ["budget-50-30-20","household-budget","daily-spending-limit","income-scenario-planning"],
 ["installment-forecast","scenario-simulator","forecast-validation"],
 ["portfolio-analysis-br","fixed-income-analysis-br","investment-tax-br","compound-interest","portfolio-risk-analysis","benchmark-comparison"],
 ["goal-prioritization","goal-progress-tracker","purchase-planning"],
 ["price-comparison","price-history-tracker","total-cost-of-ownership","purchase-affordability","promotion-monitor"],
 ["weekly-financial-report"],
 ["financial-calendar","recurring-bill-detector","payment-reminder","notification-manager","data-freshness-monitor"]
];
function assigned(agent){return (agents[agent-1]||[]).map(name=>{const [module,fn]=bindings[name];return {name,entryPoint:"server/"+module+".cjs#"+fn};});}
function resolve(name){const path=bindings[name];if(!path)throw Error("Skill desconhecida.");const fn=require("./"+path[0]+".cjs")[path[1]];if(typeof fn!=="function")throw Error("Implementação da skill ausente.");return fn;}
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
module.exports={assigned,resolve,learningSkills};
