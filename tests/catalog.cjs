const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const folder=fs.mkdtempSync(path.join(os.tmpdir(),"finan-catalog-"));process.env.FINAN_SYNC_DIR=folder;
const core=require("../server/core.cjs"),learning=require("../server/learning.cjs"),ops=require("../server/operations.cjs"),skills=require("../server/skills.cjs"),{initial,analyze}=require("../server/engine.cjs");
const month=24322;
function fixture(){
 const v=initial();ops.init(v);
 for(let n=0;n<4;n++){
  const m=month-n,date=Math.floor(m/12)+"-"+String(m%12+1).padStart(2,"0")+"-01";
  v.state.manuais.push({id:"income"+n,date,desc:"Receita fictícia",val:3000,tipo:"Entrada",cat:"OUTROS"},{id:"shop"+n,date,desc:"LOJA FICTICIA",val:100,tipo:"Saída",cat:"LAZER"});
 }
 v.state.manuais.push({id:"split",date:"2026-11-02",desc:"Compra dividida",val:100,tipo:"Saída",cat:"OUTROS",parc:2});
 v.state.edicoes.split={allocations:[{cat:"ALIMENTAÇÃO",cents:6000},{cat:"OUTROS",cents:4000}]};
 v.state.alvos={Viagem:{alvo:5000,prazo:"2027-12",contribution:300,priority:"alta"}};
 v.state.invest=[{id:"asset",nome:"Ativo fictício",tipo:"CDB",meta:"Viagem",v:{[month]:1000},liquidityDays:1,declaredRisk:"baixo"}];
 learning.record(v,{id:"category",source:"corrections",agent:3,key:"category:loja",value:{merchant:"loja",target:"OUTROS"},explicit:true,type:"procedimental"});
 v.forecasts=[{id:"past",month:month-1,availableThrough:month-2,base:10000,predicted:10000,observed:null}];
 return v;
}
function pdf(){
 const content="BT /F1 12 Tf 50 750 Td (Nubank) Tj 0 -20 Td (Vencimento 18/10/2026) Tj 0 -20 Td (01/10/2026 LOJA FICTICIA 45,90) Tj ET";
 const objects=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>","<< /Length "+Buffer.byteLength(content)+" >>\nstream\n"+content+"\nendstream"];
 let out="%PDF-1.4\n",offsets=[];
 for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(out));out+=(i+1)+" 0 obj\n"+objects[i]+"\nendobj\n";}
 const xref=Buffer.byteLength(out);out+="xref\n0 6\n0000000000 65535 f \n"+offsets.map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF";return Buffer.from(out);
}
test("74 atribuições executam parsers, cálculos, memória, análises e exportações",async t=>{
 const csv=Buffer.from("date,title,amount\n2026-10-01,LOJA FICTICIA,45.90");fs.writeFileSync(path.join(folder,"Nubank_2026-10-18.csv"),csv);
 let total=0;
 try{for(let agent=1;agent<=12;agent++)for(const {name} of skills.assigned(agent))await t.test("A"+agent+" "+name,async()=>{
  total++;const v=fixture(),store={read:()=>structuredClone(v),update:fn=>fn(v)};
  let input={},bytes,fileName,expected;
  if(name==="skill-creator")input={name:"Economia fictícia",task:5,minutes:0};
  if(["financial-orchestrator","agent-task-router"].includes(name))input={text:"Analise orçamento e metas"};
  if(name==="decision-learning")input={source:"commands",agent:1,key:"priority:agents",value:[9,5],explicit:true};
  if(name==="privacy-guard"){await assert.rejects(skills.execute(agent,name,{vault:v,month,store,input:{text:"investimento"}}),/desativada/);return;}
  if(name==="google-drive-monitor")v.drive.enabled=true;
  if(agent===2&&["import-transactions","pdf","xlsx"].includes(name)){
   bytes=csv;fileName="Nubank_2026-10-18.csv";
   if(name==="pdf"){bytes=pdf();fileName="Nubank_2026-10-18.pdf";}
   if(name==="xlsx"){const x=require("xlsx"),wb=x.utils.book_new();x.utils.book_append_sheet(wb,x.utils.aoa_to_sheet([["date","title","amount"],["2026-10-01","LOJA FICTICIA",45.9]]),"Fatura");bytes=x.write(wb,{type:"buffer",bookType:"xlsx"});fileName="Nubank_2026-10-18.xlsx";}
  }
  if(name==="merchant-recognition")input={description:"LOJA FICTICIA Parcela 1/2"};
  if(name==="category-learning")input={id:v.learning.knowledge[0].id};
  if(name==="transaction-normalizer")input={file:{nome:"f.csv",text:"01/10/2026;LOJA;12,34"},mapping:{prefix:"f",columns:{date:0,description:1,amount:2}}};
  if(name==="zero-based-budget")input={income:10000,essentials:5000,wishes:3000,savings:2000};
  if(name==="debt-payoff")input={budget:2000,debts:[{balance:10000,monthlyRate:0.01,minimum:1000}]};
  if(name==="savings-simulator")input={monthly:10000,percent:10};
  if(name==="insurance-audit")input={offers:[{provider:"A",coverage:"Cobertura declarada",monthly:10000,deductible:50000},{provider:"B",coverage:"Outra cobertura",monthly:12000,deductible:30000}]};
  if(["fixed-income-analysis-br","investment-tax-br"].includes(name))input={principal:10000,gross:11000,kind:"CDB",days:365,asOf:"2026-11-27"};
  if(name==="compound-interest")input={principal:10000,contribution:0,monthlyRate:0.01,months:2};
  if(name==="benchmark-comparison")input={before:10000,after:11000,inflation:0.02,benchmark:0.05};
  if(name==="purchase-planning")input={cash:10000,count:2,installment:5500};
  if(name==="forecast-validation")input={id:"past",actual:11000,complete:true};
  if(name==="runway-calculator")input={openingBalance:10000,incomeDelta:-300000};
  const original=require("../server/prices.cjs").research;
  if(name==="agent-browser"){input={product:"Produto fictício"};require("../server/prices.cjs").research=async product=>({product,date:new Date().toISOString(),offers:[{title:product,cents:10000}]});}
  if(["price-comparison","total-cost-of-ownership"].includes(name))input={offers:[{cents:10000,shipping:1000},{cents:12000,shipping:0}]};
  if(["price-history-tracker","purchase-affordability"].includes(name))input={result:{product:"Fictício",date:new Date().toISOString(),offers:[{title:"Oferta",source:"Loja",cents:10000}]}};
  if(name==="promotion-monitor")input={product:"Produto fictício",maxCents:10000,minutes:60};
  if(name==="payment-reminder")input={title:"Conta fictícia",date:"2026-12-01"};
  if(agent===11)input={start:"2026-11-01",end:"2026-11-30",category:"LAZER"};
  let out;try{out=await skills.execute(agent,name,{vault:v,month,input,store,bytes,fileName});}finally{require("../server/prices.cjs").research=original;}
  if(agent===11){assert(out.bytes.length>100);if(name==="xlsx")assert.equal(out.bytes.subarray(0,2).toString(),"PK");else assert(out.bytes.toString().includes("financeiro"));}
  else if(agent===2&&bytes){const snap=core.snapshot({...v.state,manuais:[],edicoes:{},arquivos:[{...out,nome:fileName}]},month);assert.equal(snap.rawItems.at(-1).val,45.9);}
  else if(name==="decision-learning")assert.deepEqual(analyze(v,1,month).plan.slice(0,2).map(r=>r.agent),[9,5]);
  else if(name==="compound-interest")assert.equal(out.total,10201);
  else if(name==="benchmark-comparison")assert(out.real>0.07&&out.real<0.08);
  else if(name==="savings-simulator")assert.equal(out.annualSaving,12000);
  else if(name==="smart-split")assert.equal(out.filter(i=>i.allocationSource==="split").reduce((s,i)=>s+Math.round(i.val*100),0),10000);
  else if(name==="zero-based-budget")assert.equal(out.zeroBased,true);
  else if(name==="debt-payoff")assert(out.avalanche.complete);
  else if(name==="insurance-audit")assert.equal(out.annualDifference,24000);
  else if(name==="purchase-planning")assert.equal(out.difference,1000);
  else if(name==="purchase-affordability"){assert.equal(out.priceCents,10000);assert(["cabe","aperta","nao-cabe","sem-renda"].includes(out.verdict));assert(out.recorded!==undefined,"continua registrando o preço pesquisado");}
  else if(name==="spending-pace")assert.equal(typeof out.status,"string");
  else if(name==="subscription-price-hike"||name==="refund-reconciliation"||name==="recurring-bill-detector")assert(Array.isArray(out));
  else if(name==="category-learning")assert(out.affected>0);
  else if(name==="merchant-recognition")assert.equal(typeof out,"string");
  else if(name==="google-drive-monitor")assert.equal(v.state.arquivos.length,1);
  else assert(out!==undefined&&out!==null,"Saída funcional "+name);
 });assert.equal(total,74);}finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test("Padrões consolidados alteram o A7; exclusão impede reaprendizagem e preserva conflitos explícitos",()=>{
 const v=fixture();learning.record(v,{id:"import1",source:"imports",agent:2,key:"import:1",value:{format:"csv"}});learning.consolidate(v);
 const recurrence=v.learning.knowledge.find(k=>k.key==="recurrence:"+core.merchant("LOJA FICTICIA"));assert(recurrence);assert.equal(recurrence.status,"ativo");
 learning.change(v,recurrence.id,"edit",{...recurrence.value,averageCents:100000});
 assert(analyze(v,7,month).projection[0].estimatedExpenses>=100000);
 learning.change(v,recurrence.id,"delete");learning.record(v,{id:"import2",source:"imports",agent:2,key:"import:2",value:{format:"csv"}});learning.consolidate(v);
 assert(!v.learning.knowledge.some(k=>k.id===recurrence.id||k.key===recurrence.key));
 learning.record(v,{source:"outcomes",agent:3,key:"category:loja",value:{target:"LAZER"}});learning.consolidate(v);
 const conflict=v.learning.knowledge.find(k=>k.status==="conflito");assert(conflict);learning.change(v,conflict.id,"delete");assert(v.learning.knowledge.some(k=>k.key==="category:loja"));
});
test("Preferências de preço mudam ranking, metas dividem margem e a prévia não usa dados reais",()=>{
 const v=fixture(),market=require("../server/market.cjs");
 market.preferences(v,{product:"Produto fictício",terms:["Marca B"],order:"criteria"});
 const result=market.record(v,{product:"Produto fictício",date:new Date().toISOString(),offers:[{title:"Marca A",cents:10000},{title:"Marca B",cents:12000}]});
 assert.equal(result.offers[0].title,"Marca B");assert.equal(result.offers[0].matchScore,1);
 v.state.alvos.Outra={alvo:50000,prazo:"2026-12",priority:"baixa"};
 const goals=analyze(v,9,month).goals;assert(goals.reduce((s,g)=>s+g.allocatedContribution,0)<=goals[0].availableMonthlyMargin);
 v.household=[{name:"NOME PRIVADO",income:999999,essential:1}];
 const preview=ops.previewCustom(v,'Analisar orçamento da categoria "LAZER" todo dia');assert.equal(preview.manifest.minutes,1440);assert(!JSON.stringify(preview).includes("NOME PRIVADO"));assert.throws(()=>ops.describeCustom("execute javascript"));
});
test("Cenário soma parcelas, mudanças de renda e saldo sem alterar lançamentos",()=>{
 const v=fixture(),before=JSON.stringify(v.state);
 const plain=require("../server/forecast.cjs").project(v,month,3);
 const altered=require("../server/forecast.cjs").project(v,month,3,{incomeDelta:-10000,openingBalance:50000,purchase:{installment:20000,count:2}});
 assert.equal(altered.projection[0].estimatedExpenses-plain.projection[0].estimatedExpenses,20000);
 assert.equal(altered.projection[2].newInstallment,0);assert.equal(altered.projection[0].income,290000);assert.equal(JSON.stringify(v.state),before);
});
