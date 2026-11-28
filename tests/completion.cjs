const test=require("node:test"),assert=require("node:assert/strict");
const {initial,analyze}=require("../server/engine.cjs");
const operations=require("../server/operations.cjs");
test("A7 utiliza o mesmo ajuste aprendido da previsão congelada",()=>{
 const v=initial();operations.init(v);
 v.learning.knowledge.push({id:"k",key:"forecast:adjustment",status:"ativo",confidence:0.8,value:{cents:1234},version:1});
 const month=require("../server/core.cjs").monthIndex(new Date());
 assert.equal(analyze(v,7,month-1).projection[0].adjustment,1234);
 assert.equal(operations.freeze(v,month).adjustment,1234);
});
test("Coordenador combina agentes e mantém contexto de período",()=>{
 const v=initial();operations.init(v);
 const result=operations.assistant(v,"Analise orçamento, metas e investimentos em 2026-10",24322,true);
 assert.deepEqual(result.agents,[9,8,6]);assert.equal(result.month,24321);
 const next=operations.assistant(v,"Explique mais detalhes nesse mesmo período",24322,false);
 assert.equal(next.month,24321);assert.deepEqual(next.agents,result.agents);
 assert(operations.assistant(v,"Apague despesas",24322,false).output.message.includes("confirmação"));
});
test("Tributos de renda fixa respeitam limites de prazo e isenções verificadas",()=>{
 const inv=require("../server/investments.cjs");
 const sample={principal:10000,gross:11000,days:180,kind:"CDB",asOf:"2026-11-27"};
 assert.equal(inv.fixedIncome(sample).ir,225);
 assert.equal(inv.fixedIncome({...sample,days:181}).ir,200);
 assert.equal(inv.fixedIncome({...sample,days:721}).ir,150);
 assert.equal(inv.fixedIncome({...sample,kind:"LCI"}).ir,0);
 assert.equal(inv.fixedIncome({...sample,days:1}).iof,110);
});
test("Rejeição contextual bloqueia repetição e memória financeira não chega à IA",async()=>{
 const v=initial();operations.init(v);
 v.learning.events.push({source:"rejected",reference:"x",value:{context:"month"},date:new Date().toISOString()});
 assert(require("../server/knowledge.cjs").rejected(v,"x","month"));
 const store={read:()=>v,update:fn=>fn(v)};
 const ai=require("../server/ai.cjs");ai.configure(v,{confirm:true,provider:"openai",model:"synthetic",key:"synthetic-key",enabled:true,dailyLimit:1});
 let body;
 const ids=await ai.route(store,"Investimento de Maria CPF 12345678901 R$ 500",async(url,options)=>{
   body=options.body;return {ok:true,text:async()=>JSON.stringify({choices:[{message:{content:'{"agents":[8]}'}}]})};
 });
 assert.deepEqual(ids,[8]);assert(!body.includes("Maria"));assert(!body.includes("12345678901"));assert(!body.includes("500"));
 await assert.rejects(ai.route(store,"investimento"),/Limite/);
});
test("Mapeamento e revisão de arquivo conservam correções por identidade única",()=>{
 const v=initial();operations.init(v);
 const mapping=require("../server/import-mapping.cjs");
 const file=mapping.apply({nome:"Ficticio.csv",text:"Loja;Montante;Data\nLOJA;12,34;01/10/2026"},mapping.validate({prefix:"Fict",columns:{date:2,description:0,amount:1},skipHeader:true}));
 const snap=require("../server/core.cjs").snapshot({...v.state,arquivos:[file]},24321);
 assert.equal(snap.items[0].val,12.34);
 const old={nome:"Nubank_2026-10-18.csv",text:"date,title,amount\n2026-10-01,LOJA,12.34"};
 const changed={...old,text:"date,title,amount\n2026-10-01,LOJA,15.67"};
 const core=require("../server/core.cjs");
 const oldId=core.snapshot({...v.state,arquivos:[old]},24321).rawItems[0].id;
 v.state.edicoes[oldId]={cat:"OUTROS",sub:"corrigida"};
 assert.equal(mapping.preserve(v,old,changed).length,0);
 const newId=core.snapshot({...v.state,arquivos:[changed]},24321).rawItems[0].id;
 assert.equal(v.state.edicoes[newId].sub,"corrigida");
});
test("Recomendação rejeitada não reaparece no mesmo contexto e resultado usa baseline congelada",()=>{
 const v=initial();operations.init(v);
 const core=require("../server/core.cjs"),m=core.monthIndex(new Date())-2;
 for(let n=0;n<3;n++){const month=m-n;v.state.manuais.push({id:"sub"+n,date:Math.floor(month/12)+"-"+String(month%12+1).padStart(2,"0")+"-01",desc:"NETFLIX",val:30,cat:"LAZER",tipo:"Saída"});}
 const rec=analyze(v,5,m).recommendations[0];assert(rec);
 v.recommendations=[rec];
 v.learning.events.push({source:"rejected",reference:rec.id,date:new Date().toISOString(),value:{context:rec.context}});
 assert.equal(analyze(v,5,m).recommendations.length,0);
 const outcome=require("../server/insights.cjs").saveOutcome(v,{confirm:true,complete:true,month:m+1,baselineMonth:m,reference:rec.id,actual:2000});
 assert.equal(outcome.baseline,3000);assert.equal(outcome.actual,2000);
});
test("Metas respeitam prioridade explícita e simulação de antecipação",()=>{
 const v=initial();operations.init(v);
 v.state.alvos={Viagem:{alvo:1000,prazo:"2027-12",priority:"baixa",contribution:100},Reserva:{alvo:2000,prazo:"2027-12",priority:"alta",contribution:200}};
 const out=analyze(v,9,24322);
 assert.equal(out.goals[0].name,"Reserva");assert.equal(out.goals[0].estimatedMonths,10);assert(out.goals[0].acceleratedMonths<=10);
});
test("Histórico de preços separa fornecedor e calcula margem somente localmente",()=>{
 const v=initial();operations.init(v);
 const market=require("../server/market.cjs"),date=new Date().toISOString();
 market.record(v,{product:"Produto fictício",date,offers:[{title:"Produto",source:"Loja A",url:"https://example.org/a",cents:10000,date}]});
 const result=market.record(v,{product:"Produto fictício",date,offers:[{title:"Produto",source:"Loja A",url:"https://example.org/a",cents:9000,date}]});
 assert.equal(result.promotions[0].saving,1000);assert.equal(v.priceHistory.length,2);
 assert(result.affordability.coverage.includes("local")||result.affordability.coverage.includes("lançamentos"));
});
test("Conciliação de saldo usa movimentos brutos e cobertura declarada",()=>{
 const v=initial();operations.init(v);
 v.state.arquivos=[{nome:"conta.ofx",ofx:{card:false,account:"synthetic",bank:"Banco fictício",entries:[{day:"2026-10-01",amount:-2000,description:"Compra",fitid:"one",type:"DEBIT"}]}}];
 require("../server/domains.cjs").update(v,{action:"balance",confirm:true,file:"conta.ofx",start:"2026-10-01",end:"2026-10-31",opening:10000,closing:8000,complete:true});
 assert.equal(analyze(v,4,24321).balances[0].status,"conciliado");
});
test("A1 distribui análises pela fila limitada e registra execução real",async()=>{
 let v=initial();const store={read:()=>structuredClone(v),update(fn){const copy=structuredClone(v);const out=fn(copy);v=copy;return out;}};
 const engine=require("../server/engine.cjs").createEngine(store);engine.enqueue(1,24322);
 await require("./helpers.cjs").waitUntil(()=>v.jobs.some(j=>j.agent===7&&j.status==="concluído"),{timeout:20000,detail:()=>JSON.stringify(v.jobs.map(({agent,status,error})=>({agent,status,error}))) });
 assert(v.jobs.some(j=>j.agent===7&&j.status==="concluído"));assert(v.agents[0].metrics.completed>=1);
});
test("Skills atribuídas apontam para funções executáveis compartilhadas",()=>{
 const registry=require("../server/skills.cjs");
 for(let id=1;id<=12;id++)for(const skill of registry.assigned(id))assert.equal(typeof registry.resolve(skill.name),"function");
 assert.equal(registry.learningSkills().length,20);
});
test("IR variável preserva isenção de ações, exceção de ETF e alíquota de FII",()=>{
 const inv=require("../server/investments.cjs"),b={sales:1500000,cost:1400000,asOf:"2026-11-27"};
 assert.equal(inv.variableIncome({...b,kind:"ACAO"}).ir,0);
 assert.equal(inv.variableIncome({...b,kind:"ETF"}).ir,15000);
 assert.equal(inv.variableIncome({...b,kind:"FII"}).ir,20000);
});
test("Memória aplica escopo, validade, reversão e exclusão sem reter chave original",()=>{
 const v=initial();operations.init(v);const l=require("../server/learning.cjs"),k=require("../server/knowledge.cjs");
 l.record(v,{id:"one",source:"commands",agent:3,key:"category:loja privada",value:{target:"OUTROS"},explicit:true,type:"procedimental"});
 const id=v.learning.knowledge[0].id;
 assert.equal(k.relevant(v,10).length,0);
 l.change(v,id,"metadata",{agents:[4],validUntil:"2020-01-01"});assert.equal(k.relevant(v,3).length,0);
 l.change(v,id,"rollback");assert.equal(k.relevant(v,3).length,1);
 l.change(v,id,"delete");
 assert(!JSON.stringify(v.learning).includes("loja privada"));
 l.record(v,{id:"two",source:"commands",agent:3,key:"category:loja privada",value:{target:"OUTROS"},explicit:true,type:"procedimental"});
 assert.equal(v.learning.knowledge.length,0);
});
test("Notificações respeitam horário, limite e deduplicação",()=>{
 const v=initial();operations.init(v);v.notificationPrefs={enabled:true,hour:9,maxDaily:1};
 v.alerts=[{id:"a",message:"Fictício"},{id:"b",message:"Outro"}];
 const deliver=require("../server/calendar.cjs").deliver;
 assert.equal(deliver(v,new Date("2026-11-27T10:00:00Z")).length,0);
 assert.equal(deliver(v,new Date("2026-11-27T13:00:00Z")).length,1);
 assert.equal(deliver(v,new Date("2026-11-27T14:00:00Z")).length,0);
});
test("Relatório personalizado e agenda produzem conteúdo exportável real",()=>{
 const v=initial();operations.init(v);
 v.state.manuais=[{id:"one",date:"2026-10-01",desc:"Fictício",val:20,cat:"OUTROS",tipo:"Saída"}];
 const report=require("../server/reports.cjs").report(v,24321,"csv","custom","2026-10-01",{end:"2026-10-31",category:"OUTROS"});
 assert(report.bytes.toString().includes("2000"));
 const schedule=require("../server/report-schedule.cjs");
 schedule.save(v,{confirm:true,period:"week"});const archive=schedule.archive(v,24321,{period:"month"});
 assert.equal(v.reportArchive[0].id,archive.id);assert(v.reportArchive[0].html.includes("Resumo financeiro"));
});
test("Pesquisa agendada não interfere no agendamento de relatórios",async()=>{
 let v=initial();operations.init(v);
 v.reportSchedules=[{id:"scheduled",period:"month",nextRun:"2099-01-01T00:00:00Z",paused:false}];
 const store={read:()=>structuredClone(v),update(fn){const copy=structuredClone(v);const out=fn(copy);v=copy;return out;}};
 const prices=require("../server/prices.cjs"),original=prices.research;
 prices.research=async product=>({product,date:new Date().toISOString(),offers:[]});
 try{const engine=require("../server/engine.cjs").createEngine(store);engine.enqueue(10,24322,undefined,"Produto fictício");await new Promise(r=>setTimeout(r,100));assert.equal(v.jobs[0].status,"concluído");}finally{prices.research=original;}
});
test("Relatório semanal filtrado inclui lançamentos dos dois meses",()=>{
 const v=initial();operations.init(v);
 v.state.manuais=[{id:"one",date:"2026-10-30",desc:"Fictício",val:20,cat:"OUTROS",tipo:"Saída"},{id:"two",date:"2026-11-02",desc:"Fictício",val:30,cat:"OUTROS",tipo:"Saída"}];
 const report=require("../server/reports.cjs").report(v,24321,"csv","week","2026-10-29",{category:"OUTROS"});
 assert(report.bytes.toString().includes('"Despesas (centavos)";"5000"'));
});
test("Preferência declarada em conversa requer confirmação e afeta próximas consultas",()=>{
 const v=initial();operations.init(v);
 const coordinator=require("../server/coordinator.cjs");
 const query="Prefiro relatórios mensais em Excel";
 assert.equal(coordinator.answer(v,query,24322,false).preferenceProposal.value.format,"xlsx");
 assert.equal(v.learning.knowledge.length,0);
 assert.throws(()=>coordinator.confirmPreference(v,query,false),/Confirme/);
 coordinator.confirmPreference(v,query,true);
 assert.equal(require("../server/knowledge.cjs").value(v,11,"report:preferences",null).period,"month");
 const ref="recommendation";v.learning.events.push({source:"rejected",reference:ref,value:{context:"x"},date:new Date().toISOString()});
 v.learning.events.push({source:"approved",reference:ref,value:{context:"x"},date:new Date().toISOString()});
 assert.equal(require("../server/knowledge.cjs").rejected(v,ref,"x"),false);
});
test("Resolução explícita de conflito preserva a preferência anterior para desfazer",()=>{
 const v=initial();operations.init(v);const l=require("../server/learning.cjs"),k=require("../server/knowledge.cjs");
 l.record(v,{id:"explicit",source:"commands",agent:8,key:"preference:risk",value:"conservador",explicit:true});
 l.record(v,{id:"inference",source:"outcomes",agent:8,key:"preference:risk",value:"moderado"});l.consolidate(v);
 const conflict=v.learning.knowledge.find(k=>k.status==="conflito");assert(conflict);
 assert.equal(k.value(v,8,"preference:risk"),"conservador");
 l.change(v,conflict.id,"approve");assert.equal(k.value(v,8,"preference:risk"),"moderado");
 l.change(v,v.learning.knowledge.find(k=>k.key==="preference:risk").id,"rollback");assert.equal(k.value(v,8,"preference:risk"),"conservador");
 assert.throws(()=>require("../server/investments.cjs").returns({before:10000,after:12000,inflation:NaN}),/inflação/);
});
test("Lembretes mensais vencidos permanecem até conclusão e o plano usa valores reais",()=>{
 const v=initial();operations.init(v);const cal=require("../server/calendar.cjs");
 const reminder=cal.saveReminder(v,{title:"Conta fictícia",date:"2026-10-10",monthly:true});
 assert.equal(cal.reminderDate(reminder,"2026-11-20"),"2026-11-10");
 reminder.completedThrough="2026-11-10";assert.equal(cal.reminderDate(reminder,"2026-11-20"),"2026-12-10");
 v.state.manuais=[{id:"one",date:"2026-10-01",desc:"Compra fictícia",val:100,cat:"LAZER",tipo:"Saída"}];
 const plan=require("../server/domains.cjs").update(v,{action:"savings-plan",confirm:true,month:24321,category:"LAZER",percent:10});
 assert.equal(plan.baseline,10000);assert.equal(plan.monthlyTarget,9000);
 assert.equal(analyze(v,5,24321).reductionPlans[0].withinTarget,false);
 assert.equal(require("../server/audit.cjs").validateOutput({cents:NaN}).valid,false);
});
