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
 }finally{child.kill("SIGTERM");await new Promise(r=>child.once("exit",r));}
});

test.after(()=>fs.rmSync(process.env.FINAN_HOME,{recursive:true,force:true}));
