const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
process.env.FINAN_HOME=fs.mkdtempSync(path.join(os.tmpdir(),"finan-test-"));
const vault=require("../server/store.cjs");
const {initial,analyze}=require("../server/engine.cjs");
const learning=require("../server/learning.cjs");
test("Cofre autenticado, restauração e chave incorreta",()=>{
 vault.setup();const store=vault.openStore(initial);
 store.update(v=>{v.state.manuais.push({id:"synthetic",date:"2026-10-01",desc:"Compra fictícia",val:12.34,tipo:"Saída",cat:"OUTROS"});});
 const backup=store.backup();assert(!fs.readFileSync(vault.dbPath).includes(Buffer.from("Compra fictícia")));
 store.update(v=>{v.state.manuais=[];});store.restore(backup);
 assert.equal(store.read().state.manuais.length,1);
 const bad=Buffer.from(backup);bad[30]^=1;assert.throws(()=>store.restore(bad));
 store.close();const key=fs.readFileSync(vault.keyPath);fs.writeFileSync(vault.keyPath,"a".repeat(64));assert.throws(()=>vault.openStore(initial));fs.writeFileSync(vault.keyPath,key);
});
test("Análises preservam centavos e fonte e não alteram lançamentos",()=>{
 const v=initial();v.state.manuais=[{id:"1",date:"2026-10-01",desc:"Compra",val:12.34,tipo:"Saída",cat:"OUTROS"}];
 const before=JSON.stringify(v.state);
 assert.equal(analyze(v,1,24321).expenses,1234);
 for(const id of [1,3,4,5,6,7,8,9,10,11,12])assert(analyze(v,id,24321));
 assert.equal(JSON.stringify(v.state),before);
});
test("Memória idempotente, preferência explícita e exclusão com bloqueio",()=>{
 const v=initial();const event={id:"1",source:"commands",agent:1,key:"format",value:"mensal",explicit:true};
 learning.record(v,event);learning.record(v,event);learning.consolidate(v);
 assert.equal(v.learning.knowledge.length,1);
 learning.record(v,{...event,id:"2",explicit:false,value:"semanal"});learning.consolidate(v);
 assert.equal(v.learning.knowledge[0].value,"mensal");
 const id=v.learning.knowledge[0].id;learning.change(v,id,"edit","anual");learning.change(v,id,"rollback");assert.equal(v.learning.knowledge[0].value,"mensal");
 learning.change(v,id,"delete");learning.record(v,{...event,id:"3"});learning.consolidate(v);assert(!v.learning.knowledge.some(k=>k.key==="format"));
});

test("Importação em worker preserva compras legítimas repetidas e reconhece arquivo renomeado",async()=>{
 const imp=require("../server/import.cjs");
 const bytes=fs.readFileSync(path.join(__dirname,"fixtures","Nubank_2026-10-18.csv"));
 const file=await imp.inWorker(bytes,"Nubank_2026-10-18.csv");
 const v=initial(),hash=imp.fileHash(bytes);
 assert.equal(imp.reconcile(v,{id:"a",name:"Nubank_2026-10-18.csv"},hash,file,new Date().toISOString()),"processado");
 assert.equal(imp.reconcile(v,{id:"b",name:"renomeado.csv"},hash,file,new Date().toISOString()),"repetido");
 assert.equal(v.state.arquivos.length,1);
});
test("Relatórios geram planilha reabrível e HTML escapado",()=>{
 const {report}=require("../server/reports.cjs"),v=initial();
 v.state.manuais=[{id:"x",date:"2026-10-01",desc:"Fictício",val:12.34,tipo:"Saída",cat:"<script>"}];
 const excel=report(v,24321,"xlsx");const wb=require("xlsx").read(excel.bytes);assert(wb.SheetNames.includes("Resumo"));
 const html=report(v,24321,"html").bytes.toString();assert(html.includes("&lt;script&gt;"));
});
test("API recusa acesso anônimo e origem externa e executa fila autenticada",async()=>{
 const {spawn}=require("node:child_process");
 const child=spawn(process.execPath,["server/http.cjs"],{cwd:path.join(__dirname,".."),env:{...process.env,FINAN_PORT:"18793"},stdio:["ignore","pipe","pipe"]});
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Servidor não iniciou")),5000);child.stdout.once("data",()=>{clearTimeout(timer);resolve();});child.once("error",reject);});
  const url="http://127.0.0.1:18793/api/";
  assert.equal((await fetch(url+"status")).status,401);
  const key=fs.readFileSync(vault.authPath,"utf8").trim(),headers={Authorization:"Bearer "+key};
  assert.equal((await fetch(url+"status",{headers:{...headers,Origin:"https://example.org"}})).status,403);
  assert.equal((await fetch(url+"status",{headers})).status,200);
  const run=await fetch(url+"run",{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify({agent:1,month:24321})});
  assert.equal(run.status,202);
  await new Promise(r=>setTimeout(r,100));
  const status=await fetch(url+"status",{headers}).then(r=>r.json());
  assert(status.jobs.some(j=>j.agent===1&&j.status==="concluído"));
  const post=async(route,value)=>fetch(url+route,{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify(value)});
  const preview=await post("custom",{action:"preview",manifest:{name:"Meu resumo",task:1,minutes:0}});
  assert.equal(preview.status,200);assert.equal((await preview.json()).synthetic,true);
  assert.equal((await post("custom",{action:"save",manifest:{name:"Meu resumo",task:1,minutes:0},confirm:true})).status,200);
  const afterCustom=await fetch(url+"status",{headers}).then(r=>r.json());
  assert.equal((await post("custom/run",{id:afterCustom.custom[0].id,month:24321})).status,202);
  assert.equal((await post("settings",{concurrency:3})).status,400);
  assert.equal((await post("settings",{concurrency:2,economic:true})).status,200);
  assert.equal((await post("assistant",{text:"Quanto gastei?",month:24321,remember:true})).status,200);
  await post("learning",{action:"consolidate"});
  assert.equal((await post("chat/clear",{confirm:true})).status,200);
  const cleared=await fetch(url+"status",{headers}).then(r=>r.json());
  assert.equal(cleared.chat.length,0);
  assert(!cleared.learning.events.some(e=>e.source==="commands"));
  assert(!cleared.learning.knowledge.some(k=>k.key.startsWith("command:")));

  assert.equal((await post("feedback",{reference:"sugestao-ficticia",approved:false,context:"Avaliar depois"})).status,200);

 }finally{child.kill("SIGTERM");await new Promise(r=>child.once("exit",r));}
});

test.after(()=>fs.rmSync(process.env.FINAN_HOME,{recursive:true,force:true}));
test("Manifestos personalizados restringem tarefas e usam somente dados sintéticos na prévia",()=>{
 const ops=require("../server/operations.cjs"),v=initial();ops.init(v);
 assert.throws(()=>ops.customManifest({name:"Teste",task:2}));
 assert.throws(()=>ops.customManifest({name:"Teste",task:5,minutes:1}));
 const result=ops.previewCustom(v,{name:"Economia",task:1,minutes:15});
 assert.equal(result.synthetic,true);assert.equal(result.result.expenses,2500);
 assert.equal(v.state.manuais.length,0);
});
test("Correções confirmadas geram regra aprendida e duplicação não duplica eventos",()=>{
 const ops=require("../server/operations.cjs"),v=initial();ops.init(v);
 const next=structuredClone(v.state);next.regras.push({k:"LOJA FICTÍCIA",t:"Mercado"});
 ops.changeState(v,next);ops.changeState(v,structuredClone(next));
 assert.equal(v.learning.events.length,1);assert.equal(v.learning.knowledge[0].status,"ativo");
});
test("Previsões congeladas recusam dados futuros e calibração exige amostra temporal",()=>{
 const ops=require("../server/operations.cjs"),v=initial(),now=require("../server/core.cjs").monthIndex(new Date());ops.init(v);
 assert.throws(()=>ops.freeze(v,now-1));
 const f=ops.freeze(v,now+1);assert.equal(ops.freeze(v,now+1).id,f.id);
 assert.throws(()=>ops.observe(v,f.id,1000,true));
 for(let i=0;i<6;i++)v.forecasts.push({id:"f"+i,month:now-7+i,predicted:1000,availableThrough:now-8,observed:null,created:"2020-01-01"});
 for(let i=0;i<6;i++)ops.observe(v,"f"+i,1200,true);
 assert(v.learning.events.some(e=>e.key==="forecast:adjustment"));
});
test("Modo imediato também consolida eventos sem confirmação explícita",()=>{
 const v=initial();learning.init(v);v.learning.mode="imediato";
 learning.record(v,{id:"implicit",source:"imports",key:"format:test",agent:2,value:{format:"csv"},type:"episódica"});
 assert.equal(v.learning.knowledge.length,1);
 learning.consolidate(v);assert.equal(v.learning.knowledge.length,1);
});
test("Pesquisa de preços envia apenas produto ao fornecedor e compara custos em centavos",async()=>{
 const prices=require("../server/prices.cjs");let called;
 const out=await prices.research("geladeira fictícia",null,async url=>{called=url;return {ok:true,text:async()=>JSON.stringify({results:[{title:"Exemplo",currency_id:"BRL",price:12.34,permalink:"https://www.mercadolivre.com.br/exemplo"}]})};});
 assert.equal(called.hostname,"api.mercadolibre.com");assert.equal(out.offers[0].cents,1234);
 assert.equal(prices.compare([{cents:1000,shipping:500},{cents:1100,shipping:0}])[0].total,1100);
 assert.throws(()=>prices.productName("1234567890123"));
 await assert.rejects(prices.research("produto exemplo",null,async()=>({ok:false,status:403})),/Nenhum preço/);
});
test("Cancelamento de tarefa na fila não altera lançamentos",async()=>{
 const vaultStore=vault.openStore(initial);const {createEngine}=require("../server/engine.cjs");const engine=createEngine(vaultStore);
 const id=engine.enqueue(1,24321);engine.cancel(id);
 await new Promise(r=>setTimeout(r,40));
 assert.equal(vaultStore.read().jobs.find(j=>j.id===id).status,"cancelado");
 vaultStore.close();
});
test("Relatórios anuais e semanais respeitam o período solicitado",()=>{
 const v=initial();v.state.manuais=[
 {id:"a",date:"2026-10-01",desc:"Compra",val:12.34,tipo:"Saída",cat:"OUTROS"},
 {id:"b",date:"2026-10-15",desc:"Compra",val:50,tipo:"Saída",cat:"OUTROS"}];
 const {report}=require("../server/reports.cjs");
 const annual=report(v,24321,"csv","year").bytes.toString();
 assert(annual.includes('6234'));
 const week=report(v,24321,"csv","week","2026-10-01").bytes.toString();
 assert(week.includes('1234'));assert(!week.includes('6234'));
 assert.throws(()=>report(v,24321,"html","week","2026-02-31"));
});
test("Assistente encaminha auditoria e não executa alterações por texto livre",()=>{
 const ops=require("../server/operations.cjs"),v=initial();ops.init(v);
 const before=JSON.stringify(v.state);
 const audit=ops.assistant(v,"Revise duplicidades",24321,false);
 assert.equal(audit.agent,4);assert(Array.isArray(audit.output.duplicates));
 const changing=ops.assistant(v,"Apague as despesas",24321,false);
 assert(changing.output.message.includes("confirmação"));assert.equal(JSON.stringify(v.state),before);
});
test("Importador processa XLSX e PDF sintéticos pelo worker isolado",async()=>{
 const imp=require("../server/import.cjs"),xlsx=require("xlsx");
 const wb=xlsx.utils.book_new();
 xlsx.utils.book_append_sheet(wb,xlsx.utils.aoa_to_sheet([["date","title","amount"],["2026-10-01","LOJA FICTICIA",45.9]]),"Fatura");
 const sheet=await imp.inWorker(xlsx.write(wb,{type:"buffer",bookType:"xlsx"}),"Nubank_2026-10-18.xlsx");
 assert.equal(sheet.rows.length,2);
 const content="BT /F1 12 Tf 50 750 Td (Nubank) Tj 0 -20 Td (Vencimento 18/10/2026) Tj 0 -20 Td (01/10/2026 LOJA FICTICIA 45,90) Tj ET";
 const objects=[
 "<< /Type /Catalog /Pages 2 0 R >>",
 "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
 "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
 "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
 "<< /Length "+Buffer.byteLength(content)+" >>\nstream\n"+content+"\nendstream"
 ];
 let pdf="%PDF-1.4\n";const offsets=[0];
 for(let index=0;index<objects.length;index++){offsets.push(Buffer.byteLength(pdf));pdf+=(index+1)+" 0 obj\n"+objects[index]+"\nendobj\n";}
 const xref=Buffer.byteLength(pdf);
 pdf+="xref\n0 6\n0000000000 65535 f \n"+offsets.slice(1).map(offset=>String(offset).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF";
 const parsed=await imp.inWorker(Buffer.from(pdf),"Nubank_2026-10-18.pdf");
 assert(parsed.text.includes("45,90"));assert(parsed.text.includes("LOJA FICTICIA"));
});
test("Migração rejeita datas inválidas e estrutura perigosa antes de substituir os dados",()=>{
 const ops=require("../server/operations.cjs"),v=initial();ops.init(v);
 const bad=structuredClone(v.state);
 bad.manuais=[{id:"invalid",date:"2026-02-31",val:20,desc:"Fictício"}];
 assert.throws(()=>ops.changeState(v,bad),/data inválida/);
 assert.equal(v.state.manuais.length,0);
 const unsafe=JSON.parse(JSON.stringify(v.state).replace('"edicoes":{}','"edicoes":{"__proto__":{"unsafe":true}}'));
 assert.throws(()=>ops.changeState(v,unsafe),/chave não permitida/);
});
