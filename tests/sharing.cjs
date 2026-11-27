const test=require("node:test"),assert=require("node:assert/strict"),sh=require("../src/sharing.js"),core=require("../server/core.cjs");
const DAY="2026-11-27",M=24322,opts={today:DAY,through:M+12};
function fixture(){const state=core.blank();sh.init(state);const raw=()=>core.snapshot(state,M).rawItems;const cmd=c=>sh.mutate(state,{...c,confirm:true},raw(),opts);const ana=cmd({action:"participant",name:"Ana Silva",aliases:["ANA PIX"]}).id,bruno=cmd({action:"participant",name:"Bruno Souza",aliases:[]}).id;
 const expense=(changes={})=>cmd({action:"expense",expense:{title:"Netflix",company:"netflix",category:"LAZER",type:"subscription",periodicity:"monthly",amount:10000,start:"2026-11-01",payerId:"self",method:"equal",shares:[{personId:"self",dueDay:10},{personId:ana,dueDay:10}],originalPaid:true,...changes}});
 const view=o=>sh.summary(state,raw(),{month:M,today:DAY,...o});
 const bank=(id,amount,day="2026-11-10",description="PIX ANA SILVA NETFLIX",payer="Ana Silva")=>{state.arquivos.push({nome:id+".ofx",ofx:{card:false,account:"BANK|FAKE",bank:"Banco Fictício",entries:[{day,amount,description,payer,fitid:id,type:amount>0?"CREDIT":"DEBIT"}]}});return raw().find(i=>i.transactionId===id).id;};
 return {state,raw,cmd,ana,bruno,expense,view,bank};}
test("Divisões igualitárias, percentuais e individuais conservam centavos",()=>{
 assert.deepEqual(sh.divide(10001,[{personId:"self"},{personId:"a"},{personId:"b"}],"equal").map(p=>p.cents),[3334,3334,3333]);
 assert.deepEqual(sh.divide(10001,[{personId:"self",value:6000},{personId:"a",value:4000}],"percent").map(p=>p.cents),[6001,4000]);
 assert.deepEqual(sh.divide(10001,[{personId:"self",value:1},{personId:"a",value:10000}],"fixed").map(p=>p.cents),[1,10000]);
 assert.throws(()=>sh.divide(100,[{personId:"a",value:50},{personId:"b",value:40}],"percent"));
});
test("Parcelas distribuem o total e preservam os totais de cada participante",()=>{
 const f=fixture();f.expense({type:"installment",amount:10001,count:3});const cycles=f.state.sharing.cycles;assert.equal(cycles.reduce((s,c)=>s+c.total,0),10001);assert.equal(cycles.reduce((s,c)=>s+c.shares.find(p=>p.personId===f.ana).cents,0),5000);assert(cycles.every(c=>c.shares.reduce((s,p)=>s+p.cents,0)===c.total));
});
test("Reajuste futuro preserva meses anteriores, cancelamento e agendamentos posteriores",()=>{
 const f=fixture(),e=f.expense();const november=f.state.sharing.cycles.find(c=>c.month===M),frozen=JSON.stringify(november);
 f.cmd({action:"revise",id:e.id,effectiveFrom:"2027-02-01",changes:{amount:12000}});f.cmd({action:"revise",id:e.id,effectiveFrom:"2026-12-01",changes:{amount:11000}});
 assert.equal(JSON.stringify(f.state.sharing.cycles.find(c=>c.id===november.id)),frozen);
 assert.equal(f.state.sharing.cycles.find(c=>!c.superseded&&c.month===M+1).total,11000);assert.equal(f.state.sharing.cycles.find(c=>!c.superseded&&c.month===M+3).total,12000);
 f.cmd({action:"cancel",id:e.id,effectiveFrom:"2027-01-01"});assert(!f.state.sharing.cycles.some(c=>!c.superseded&&c.date>="2027-01-01"));assert.throws(()=>f.cmd({action:"revise",id:e.id,effectiveFrom:"2026-11-01",changes:{amount:1}}));
});
test("Recebimento vinculado é recuperação de despesa, preservando movimento bancário e 50/30/20",()=>{
 const f=fixture();f.expense();const q=f.view().charges[0],txn=f.bank("pix1",5000);f.cmd({action:"receipt",txnId:txn,allocations:[{chargeId:q.id,cents:5000}]});const snap=core.snapshot(f.state,M);
 assert.equal(snap.rawItems.find(i=>i.id===txn).val,50);assert.equal(snap.rawItems.find(i=>i.id===txn).tipo,"Entrada");assert.equal(snap.items.filter(i=>!i.ign&&i.tipo==="Entrada").reduce((s,i)=>s+Math.round(i.val*100),0),0);
 assert.equal(snap.items.filter(i=>!i.ign&&i.tipo!=="Entrada").reduce((s,i)=>s+Math.round(i.val*100),0),5000);assert.equal(f.view().totals.netCurrent,5000);assert.equal(f.view().charges[0].status,"confirmado");
 assert.throws(()=>f.cmd({action:"receipt",txnId:txn,allocations:[{chargeId:q.id,cents:1}]}));
});
test("Recebimentos parciais, agrupados e valor excedente não são usados duas vezes",()=>{
 const f=fixture();f.expense();f.expense({title:"Spotify"});const qs=f.view().charges,txn=f.bank("parcial",3000);
 f.cmd({action:"receipt",txnId:txn,allocations:[{chargeId:qs[0].id,cents:2000}]});f.cmd({action:"receipt",txnId:txn,allocations:[{chargeId:qs[1].id,cents:1000}]});assert.equal(f.view().charges[0].status,"parcial");
 assert.throws(()=>f.cmd({action:"receipt",txnId:txn,allocations:[{chargeId:qs[0].id,cents:1}]}));
 const grouped=f.bank("grupo",8000);f.cmd({action:"receipt",txnId:grouped,allocations:[{chargeId:qs[0].id,cents:3000},{chargeId:qs[1].id,cents:4000}]});assert(f.view().charges.every(q=>q.remaining===0));
 const snap=core.snapshot(f.state,M);assert.equal(snap.items.filter(i=>!i.ign&&i.tipo==="Entrada").reduce((s,i)=>s+Math.round(i.val*100),0),1000);
});
test("Reversão e correção conservam trilha, liberam vínculo e não geram renda falsa",()=>{
 const f=fixture();f.expense();f.expense({title:"Outra"});const q=f.view().charges,txn=f.bank("r",5000),r=f.cmd({action:"receipt",txnId:txn,allocations:[{chargeId:q[0].id,cents:5000}]});
 const corrected=f.cmd({action:"correct",id:r.id,reason:"Destinação incorreta",txnId:txn,allocations:[{chargeId:q[1].id,cents:5000}]});assert(f.state.sharing.receipts.find(x=>x.id===r.id).reversed);assert.equal(f.view().charges[0].received,0);
 f.cmd({action:"reverse",id:corrected.id,reason:"Estorno do recebimento"});assert.equal(f.view().totals.received,0);assert(f.state.sharing.audit.some(a=>a.action==="correct"));assert.equal(core.snapshot(f.state,M).items.filter(i=>i.id===txn)[0].val,50);
});
test("Dispensa não inventa recebimento e pode ser desfeita",()=>{
 const f=fixture();f.expense();const q=f.view().charges[0],w=f.cmd({action:"waive",chargeId:q.id,reason:"Participação dispensada"});assert.equal(f.view().charges[0].status,"dispensado");assert.equal(f.view().totals.received,0);assert.equal(f.view().totals.expectedFinal,10000);
 f.cmd({action:"unwaive",id:w.id});assert.equal(f.view().totals.pending,5000);
});
test("Valor semelhante, identidade ausente ou ambiguidades nunca confirmam automaticamente",()=>{
 const f=fixture();f.expense();f.expense({title:"Outra assinatura"});f.bank("duvida",5000,"2026-11-10","Transferência recebida","");f.cmd({action:"reconcile"});assert(f.view().candidates.length>0);assert.equal(f.state.sharing.receipts.length,0);assert(f.view().candidates.every(c=>c.confidence<0.8));
 const candidate=f.view().candidates[0];f.cmd({action:"reject",id:candidate.id});f.cmd({action:"reconcile"});assert.equal(f.view().candidates.length,0);
});
test("Regra automática exige consentimento, histórico bancário e evidências independentes",()=>{
 const f=fixture();f.expense({start:"2026-10-01"});const old=f.view({month:M-1}).charges[0],oldTxn=f.bank("outubro",5000,"2026-10-10");f.cmd({action:"receipt",txnId:oldTxn,allocations:[{chargeId:old.id,cents:5000}]});
 f.cmd({action:"participant",id:f.ana,name:"Ana Silva",aliases:[],autoReconcile:true});f.bank("novembro",5000);f.cmd({action:"reconcile"});assert.equal(f.view().totals.received,5000);assert(f.state.sharing.receipts.some(r=>r.automatic));const n=f.state.sharing.receipts.length;f.cmd({action:"reconcile"});assert.equal(f.state.sharing.receipts.length,n);
});
test("Antecipações, atrasos e extratos alterados são apresentados corretamente",()=>{
 const f=fixture();f.expense({start:"2026-12-01"});const early=f.bank("antecipado",5000,"2026-11-10");f.cmd({action:"reconcile"});assert(f.view({month:M+1}).candidates.some(c=>c.timing==="antecipado"));const q=f.view({month:M+1}).charges[0];f.cmd({action:"receipt",txnId:early,allocations:[{chargeId:q.id,cents:5000}]});
 const e=f.state.arquivos.find(e=>e.nome==="antecipado.ofx");e.ofx.entries[0].amount=3000;assert(f.view({month:M+1}).issues.length);assert.equal(f.view({month:M+1}).charges[0].received,0);assert.equal(f.view({month:M+1}).charges[0].status,"aguardando conferência");
});
test("Recebimento manual pode ser vinculado ao banco sem duplicar efeito financeiro",()=>{
 const f=fixture();f.expense();const q=f.view().charges[0],r=f.cmd({action:"receipt",date:"2026-11-10",reference:"DINHEIRO-001",allocations:[{chargeId:q.id,cents:5000}]});assert.equal(f.view().totals.received,5000);
 const txn=f.bank("anexo",5000);f.cmd({action:"attach",id:r.id,txnId:txn});assert.equal(core.snapshot(f.state,M).items.filter(i=>!i.ign&&i.tipo!=="Entrada").reduce((s,i)=>s+Math.round(i.val*100),0),5000);
});
test("Pagamento original manual pode ser vinculado ao extrato sem duplicar despesa",()=>{
 const f=fixture();f.expense();const txn=f.bank("saida",-10000,"2026-11-01","NETFLIX","");const cycle=f.view().cycles[0];f.cmd({action:"linkOriginal",cycleId:cycle.id,txnId:txn});const s=core.snapshot(f.state,M);assert.equal(s.items.filter(i=>!i.ign&&i.tipo!=="Entrada").reduce((sum,i)=>sum+Math.round(i.val*100),0),10000);
});
test("Pagador original terceiro gera obrigação própria, sem fingir desembolso bruto",()=>{
 const f=fixture();f.expense({payerId:f.ana});const q=f.view().charges[0];assert.equal(q.direction,"outgoing");assert.equal(f.view().totals.grossPaid,0);const txn=f.bank("minha-parte",-5000);f.cmd({action:"receipt",txnId:txn,allocations:[{chargeId:q.id,cents:5000}]});assert.equal(f.view().totals.netCurrent,5000);assert.equal(core.snapshot(f.state,M).items.filter(i=>!i.ign&&i.tipo!=="Entrada").reduce((s,i)=>s+Math.round(i.val*100),0),5000);
});
test("CSV bancário com tipo, pagador e identificador participa da conciliação",()=>{
 const f=fixture();f.expense();f.state.arquivos.push({nome:"extrato.csv",text:"Data;Descrição;Valor;Tipo;Pagador;Identificador\n10/11/2026;PIX NETFLIX;50,00;Crédito;Ana Silva;E2E-001"});const txn=f.raw().find(i=>i.transactionId==="E2E-001");assert(txn);assert.equal(txn.tipo,"Entrada");assert.equal(txn.payer,"Ana Silva");f.cmd({action:"reconcile"});assert(f.view().candidates.length>0);
});
test("Estado reinicializado conserva pagamentos, histórico, previsão e relatórios",()=>{
 const f=fixture();f.expense();const q=f.view().charges[0],txn=f.bank("persist",2500);f.cmd({action:"receipt",txnId:txn,allocations:[{chargeId:q.id,cents:2500}]});
 const state=JSON.parse(JSON.stringify(f.state)),{initial,analyze}=require("../server/engine.cjs"),v=initial();v.state=state;v.lastImport="2026-11-10T12:00:00Z";require("../server/operations.cjs").init(v);
 assert.equal(analyze(v,6,M).sharing.totals.received,2500);assert.equal(analyze(v,5,M).sharing.subscriptions[0].netCurrent,7500);assert(analyze(v,12,M).alerts.some(a=>a.id.startsWith("sharing:")));
 const forecast=analyze(v,7,M).projection[0];assert.equal(forecast.expectedRecoveries,5000);assert.equal(forecast.alreadyReceivedForCycle,0);
 const csv=require("../server/sharing.cjs").report(v,{month:M,format:"csv"});assert(csv.bytes.toString().includes("Ana Silva"));assert(require("../server/reports.cjs").report(v,M,"html").bytes.toString().includes("Recuperações confirmadas"));
 const statement=sh.statement(state,core.snapshot(state,M).rawItems,f.ana,{month:M});assert.equal(statement.pending,2500);assert(statement.message.includes("25,00"));
});
test("Parcelas informadas individualmente e limites de divisão inválidos são conferidos",()=>{
 const f=fixture();f.expense({type:"installment",amount:10001,count:3,installmentAmounts:[3333,3333,3335]});assert.deepEqual(f.state.sharing.cycles.map(c=>c.total),[3333,3333,3335]);
 assert.throws(()=>f.expense({type:"installment",amount:10001,count:3,installmentAmounts:[3333,3333,3333]}));
});
test("Vencimento individual anterior ao início avança para o próximo mês",()=>{
 const f=fixture();f.expense({start:"2026-11-27"});assert.equal(f.view().charges[0].due,"2026-12-10");assert.equal(f.view().charges[0].status,"pendente");
});
test("Exportações respeitam situação e despesa e CSV conserva a conta bancária",()=>{
 const f=fixture(),e=f.expense();f.expense({title:"Spotify"});const q=f.view().charges.find(q=>q.expenseId===e.id),txn=f.bank("relatorio",5000);f.cmd({action:"receipt",txnId:txn,allocations:[{chargeId:q.id,cents:5000}]});
 const v=require("../server/engine.cjs").initial();v.state=f.state;
 const csv=require("../server/sharing.cjs").report(v,{month:M,expenseId:e.id,status:"confirmado",format:"csv"}).bytes.toString();assert(csv.includes("Netflix"));assert(!csv.includes("Spotify"));
 const noRows=require("../server/sharing.cjs").report(v,{month:M,expenseId:e.id,status:"pendente",format:"csv"}).bytes.toString();assert(!noRows.includes("Netflix"));
 const rows=[["Data","Descrição","Valor","Tipo","Conta","Banco"],["10/11/2026","PIX","50,00","Crédito","123-4","Banco Fictício"]];assert.equal(sh.bankRows(rows,"extrato.csv").explicitAccount,"123-4");assert.throws(()=>sh.bankRows([rows[0],[...rows[1].slice(0,3),"aleatório",...rows[1].slice(4)]],"extrato.csv"));assert.throws(()=>sh.bankRows([rows[0],["10/11/2026","PIX",Infinity,"Crédito","123-4","Banco Fictício"]],"extrato.csv"));
});
test("Capi consulta pessoas por nome e aliases sem inventar recebimentos",()=>{
 const f=fixture();f.expense();const answer=sh.conversation(f.state,f.raw(),"Quanto Ana me deve nos compartilhamentos?",{month:M});assert(answer.message.includes("Ana Silva"));assert(answer.message.includes("50,00"));assert.equal(answer.participations[0].received,0);assert.equal(sh.conversation(f.state,f.raw(),"Qual o saldo?",{month:M}),null);
 const q=f.view().charges[0],txn=f.bank("pessoa",2500);f.cmd({action:"receipt",txnId:txn,allocations:[{chargeId:q.id,cents:2500}]});assert(sh.conversation(f.state,f.raw(),"Quanto ANA PIX me deve?",{month:M}).message.includes("25,00"));
});
test("Pagamento original exige período compatível e data confirmada",()=>{
 const f=fixture();f.expense({originalPaid:false});const q=f.view().cycles[0],txn=f.bank("saida-outubro",-10000,"2026-10-10");assert.throws(()=>f.cmd({action:"fund",cycleId:q.id,txnId:txn}));assert.throws(()=>f.cmd({action:"fund",cycleId:q.id,date:"2026-12-01"}));
});
