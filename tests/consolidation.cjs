const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{spawn}=require("node:child_process");
const core=require("../server/core.cjs"),{initial,analyze}=require("../server/engine.cjs"),ops=require("../server/operations.cjs"),learning=require("../server/learning.cjs");
test("Consulta contextual filtra categoria e preserva o prazo real de parcelas",()=>{
 const v=initial();ops.init(v);
 v.state.manuais=[{id:"l",date:"2026-10-01",desc:"Lazer fictício",val:100,tipo:"Saída",cat:"LAZER",parc:3},{id:"s",date:"2026-10-01",desc:"Outro",val:50,tipo:"Saída",cat:"SAÚDE"}];
 const answer=ops.assistant(v,"Quanto gastei em lazer em outubro de 2026?",24322,true);
 assert.equal(answer.month,24321);assert.equal(answer.output.expenses,10000);assert.equal(answer.filters.category,"LAZER");
 const next=ops.assistant(v,"Explique mais detalhes",24322,false);assert.equal(next.month,24321);assert.equal(next.output.expenses,10000);
 const original=core.snapshot(v.state,24321).items.find(i=>i.id==="l"),scoped=core.snapshot(core.subset(v.state,24321,{category:"LAZER"}),24321).items[0];
 assert.equal(scoped.m,original.m);assert.equal(scoped.mEnd,original.mEnd);
 assert.equal(require("../server/coordinator.cjs").interpret(v,"Pesquise preços",24322).agents[0],10);
 assert.equal(require("../server/coordinator.cjs").interpret(v,"Sincronize arquivos novos",24322).agents[0],2);
});
test("Exclusão remove regras automáticas e mapeamentos, preservando edições manuais",()=>{
 const v=initial();ops.init(v);v.state.regras=[{k:"loja",t:"LAZER"}];v.state.edicoes.manual={cat:"SAÚDE"};
 learning.record(v,{source:"corrections",agent:3,key:"category:loja",value:{merchant:"loja",target:"LAZER"},explicit:true});
 learning.change(v,v.learning.knowledge[0].id,"delete");assert.equal(v.state.regras.length,0);assert.equal(v.state.edicoes.manual.cat,"SAÚDE");
 const mapping={prefix:"Ficticio",columns:{date:0,description:1,amount:2},skipHeader:true};v.importMappings=[mapping];
 learning.record(v,{source:"corrections",agent:2,key:"format:Ficticio",value:mapping,explicit:true});
 const id=v.learning.knowledge[0].id;learning.change(v,id,"edit",{...mapping,invert:true});assert.equal(v.importMappings[0].invert,true);
 learning.change(v,id,"delete");assert.equal(v.importMappings.length,0);
});
test("Compartilhamento pode ser revogado; calibração respeita controle e memória explícita",()=>{
 const v=initial();ops.init(v);
 learning.record(v,{source:"commands",agent:1,key:"protected:LAZER",value:true,explicit:true});
 assert(require("../server/knowledge.cjs").value(v,5,"protected:LAZER",false));v.learning.sharing=false;
 assert.equal(require("../server/knowledge.cjs").value(v,5,"protected:LAZER",false),false);v.learning.sharing=true;
 const m=core.monthIndex(new Date());v.forecasts=Array.from({length:6},(_,i)=>({id:String(i),month:m-6+i,availableThrough:m-7+i,base:10000,predicted:10000,observed:11000,error:1000,bias:1000}));
 v.learning.autoCalibrate=false;assert.equal(ops.observe(v,"5",11000,true).status,"versão anterior preservada");
 v.learning.autoCalibrate=true;assert.equal(ops.observe(v,"5",11000,true).status,"ajuste validado aplicado");
 assert.equal(analyze(v,7,m).projection[0].adjustment,1000);
 assert.equal(learning.statistics(v).forecastMAE,1000);
});
test("Preferências de investimento alteram conferência de risco e liquidez",()=>{
 const v=initial();ops.init(v);const month=24322;
 v.state.invest=[{id:"a",nome:"Ativo fictício",tipo:"ETF",v:{[month]:1000},declaredRisk:"alto",liquidityDays:30}];
 learning.record(v,{source:"commands",agent:8,key:"preference:risk",value:"conservador",explicit:true});
 learning.record(v,{source:"commands",agent:8,key:"investment:liquidity-days",value:7,explicit:true});
 const out=analyze(v,8,month);assert.equal(out.suitability[0].reasons.length,2);
});
test("API recupera backup, controla configurações e remove somente cópias do Drive",async()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),"finan-http35-")),folder=path.join(home,"folder");fs.mkdirSync(folder);
 const file=path.join(folder,"Nubank_2026-10-18.csv");fs.writeFileSync(file,"date,title,amount\n2026-10-01,LOJA FICTICIA,45.9");
 const child=spawn(process.execPath,["server/http.cjs"],{cwd:path.join(__dirname,".."),env:{...process.env,FINAN_HOME:home,FINAN_SYNC_DIR:folder,FINAN_PORT:"18798"},stdio:["ignore","pipe","pipe"]});
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Inicialização excedida")),5000);child.stdout.once("data",()=>{clearTimeout(timer);resolve();});child.once("error",reject);});
  const key=fs.readFileSync(path.join(home,"access.key"),"utf8").trim();
  const request=async(route,data)=>{const r=await fetch("http://127.0.0.1:18798/api/"+route,{method:data?"POST":"GET",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:data?JSON.stringify(data):undefined});const out=await r.json();assert(r.ok,out.error);return out;};
  const state=core.blank();state.manuais=[{id:"personal",date:"2026-10-01",desc:"Manual fictício",val:20,cat:"OUTROS",tipo:"Saída"}];
  await request("state",{state,rev:0,confirm:true});
  const backup=Buffer.from(await(await fetch("http://127.0.0.1:18798/api/backup",{headers:{Authorization:"Bearer "+key}})).arrayBuffer());
  state.manuais=[];await request("state",{state,rev:1,confirm:true});
  const restored=await fetch("http://127.0.0.1:18798/api/restore",{method:"POST",headers:{Authorization:"Bearer "+key,"X-Finan-Confirm":"restore"},body:backup});assert(restored.ok);assert(fs.existsSync(path.join(home,"before-restore.enc")));
  assert.equal((await request("state")).state.manuais.length,1);assert.equal((await request("status")).ai.enabled,false);
  await request("learning",{action:"settings",sharing:false,autoCalibrate:false});assert.equal((await request("status")).learning.sharing,false);
  await request("settings",{driveMinutes:30});assert.equal((await request("status")).settings.driveMinutes,30);
  await request("drive",{confirm:true,enabled:true});const job=await request("run",{agent:2});
  for(let n=0;n<50;n++){const s=await request("status");if(s.jobs.find(j=>j.id===job.id)?.status==="concluído")break;await new Promise(r=>setTimeout(r,20));}
  assert.equal((await request("state")).state.arquivos.length,1);
  await request("drive",{confirm:true,enabled:false});
  for(let n=0;n<50;n++){if(!(await request("status")).jobs.some(j=>["fila","executando"].includes(j.status)))break;await new Promise(r=>setTimeout(r,20));}
  const status=await request("status");assert.equal(status.agents.reduce((sum,a)=>sum+a.skills.length,0),74);
  const purged=await request("drive/purge",{confirm:true,rev:status.rev});assert.equal(purged.removed,1);assert(fs.existsSync(file));assert.equal((await request("state")).state.manuais.length,1);
  const scenario=await request("forecast/scenario",{month:24322,count:2,options:{declaredIncome:10000,openingBalance:5000,purchase:{installment:1000,count:1}}});assert.equal(scenario.projection[0].newInstallment,1000);assert.equal(scenario.projection[1].newInstallment,0);
 }finally{const exit=new Promise(r=>child.once("exit",r));child.kill("SIGTERM");await exit;fs.rmSync(home,{recursive:true,force:true});}
});
