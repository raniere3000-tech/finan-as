const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),{spawn}=require("node:child_process");
test("Drive, agentes, aprendizagens, relatórios e reinício preservam conciliações no cofre criptografado",async()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),"finan-sharing-api-")),folder=path.join(home,"files"),port=18810;fs.mkdirSync(folder);let server;
 const start=async()=>{server=spawn(process.execPath,["server/http.cjs"],{cwd:path.join(__dirname,".."),env:{...process.env,FINAN_HOME:home,FINAN_PORT:String(port),FINAN_SYNC_DIR:folder},stdio:["ignore","pipe","pipe"]});await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Servidor não iniciou")),5000);server.stdout.once("data",()=>{clearTimeout(timer);resolve();});server.once("error",reject);});};
 const stop=async()=>{if(!server)return;const old=server;server=null;const exit=new Promise(r=>old.once("exit",r));old.kill("SIGTERM");await exit;};
 try{
  await start();const key=fs.readFileSync(path.join(home,"access.key"),"utf8").trim();
  const request=async(route,data,ok=true)=>{const r=await fetch("http://127.0.0.1:"+port+"/api/"+route,{method:data?"POST":"GET",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:data?JSON.stringify(data):undefined});const out=await r.json();if(ok)assert(r.ok,out.error);else assert(!r.ok);return out;};
  const view=()=>request("sharing?month=24322");
  const command=async data=>{const v=await view();return request("sharing",{...data,rev:v.rev,revision:v.revision,confirm:true});};
  const participant=(await command({action:"participant",name:"Ana Silva",aliases:[],autoReconcile:false})).result.id;
  await command({action:"expense",expense:{title:"Netflix",company:"netflix",category:"LAZER",type:"subscription",periodicity:"monthly",amount:9000,start:"2026-11-01",payerId:"self",method:"equal",shares:[{personId:"self",dueDay:10},{personId:participant,dueDay:10}],originalPaid:true}});
  fs.writeFileSync(path.join(folder,"extrato.csv"),"Data;Descrição;Valor;Tipo;Pagador;Identificador\n10/11/2026;PIX ANA SILVA NETFLIX;45,00;Crédito;Ana Silva;E2E-ONE");
  const wait=async()=>{for(let n=0;n<100;n++){const s=await request("status");if(!s.jobs.some(j=>["fila","executando"].includes(j.status)))return s;await new Promise(r=>setTimeout(r,25));}throw Error("Fila não concluiu");};
  await request("drive",{confirm:true,enabled:true});await request("run",{agent:2});await wait();let v=await view();assert(v.candidates.length>0);assert.equal(v.receipts.length,0);assert(v.lastImport);
  const old=v,txn=v.transactions.find(t=>t.transactionId==="E2E-ONE"),q=v.charges[0];
  await command({action:"receipt",txnId:txn.id,allocations:[{chargeId:q.id,cents:4500}],learnAlias:"ANA PIX",personId:participant});
  await request("sharing",{action:"receipt",txnId:txn.id,allocations:[{chargeId:q.id,cents:4500}],confirm:true,rev:old.rev,revision:old.revision},false);
  const status=await request("status");assert(status.learning.knowledge.some(k=>k.key.startsWith("payer:")&&k.agent===3));assert.equal((await view()).receipts.length,1);
  fs.writeFileSync(path.join(folder,"extrato2.csv"),"Data;Descrição;Valor;Tipo;Pagador;Identificador\n20/11/2026;PIX NETFLIX;45,00;Crédito;ANA PIX;E2E-TWO");
  await request("run",{agent:2});await wait();v=await request("sharing?includeFuture=true");const second=v.transactions.find(t=>t.transactionId==="E2E-TWO"),december=v.charges.find(q=>q.month===24323);
  await command({action:"receipt",txnId:second.id,allocations:[{chargeId:december.id,cents:4500}]});
  await request("run",{agent:3});let s=await wait();const a3=s.jobs.filter(j=>j.agent===3&&j.status==="concluído").at(-1);assert(a3.output.sharing.payers.some(p=>p.transactionId===second.id&&p.matches.includes(participant)));
  const forecast=await request("forecast/scenario",{month:24322,count:2});assert.equal(forecast.projection[0].alreadyReceivedForCycle,4500);assert.equal(forecast.projection[0].expectedRecoveries,0);
  const answer=await request("assistant",{text:"Quanto Ana Silva deve nos compartilhamentos?",month:24322});assert(answer.message.includes("Ana Silva"));assert.equal(answer.output.sharing.received,4500);
  const report=await fetch("http://127.0.0.1:"+port+"/api/sharing/report?format=xlsx&personId="+participant,{headers:{Authorization:"Bearer "+key}});assert(report.ok);assert.equal(Buffer.from(await report.arrayBuffer()).subarray(0,2).toString(),"PK");
  const count=(await view()).history.length;await stop();assert(!fs.readFileSync(path.join(home,"finan.sqlite")).includes(Buffer.from("Ana Silva")));await start();v=await view();assert.equal(v.receipts.filter(r=>!r.reversed).length,2);assert.equal(v.history.length,count);assert.equal(v.totals.pending,0);
  await request("run",{agent:4});await wait();assert.equal((await view()).receipts.length,2);
 }finally{await stop();fs.rmSync(home,{recursive:true,force:true});}
});
