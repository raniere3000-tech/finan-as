const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const {timingSafeEqual}=require("node:crypto");
const vault=require("./store.cjs");
const {initial,createEngine}=require("./engine.cjs");
const root=path.join(__dirname,"..");
vault.setup();
const store=vault.openStore(initial);
const engine=createEngine(store);
const learning=require("./learning.cjs");
const operations=require("./operations.cjs");
store.update(v=>learning.init(v));
const port=Number(process.env.FINAN_PORT||8793);
const origin="http://127.0.0.1:"+port;
const token=vault.secret(vault.authPath);
const oauth = require("./oauth.cjs").createOAuth(store, origin);
const drive = require("./drive.cjs");
drive.configure(oauth);
function auth(req) {
  const value=String(req.headers.authorization||"").replace(/^Bearer /,"");
  return value.length===token.length&&timingSafeEqual(Buffer.from(value),Buffer.from(token));
}
async function body(req) {
  let length=0;const chunks=[];
  for await(const chunk of req){length+=chunk.length;if(length>12*1024*1024)throw Error("Requisição acima do limite.");chunks.push(chunk);}
  return JSON.parse(Buffer.concat(chunks).toString()||"{}");
}
const server=http.createServer(async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Referrer-Policy","no-referrer");
  res.setHeader("X-Frame-Options","DENY");
  const reply=(status,data)=>{res.writeHead(status,{"Content-Type":"application/json; charset=utf-8"});res.end(JSON.stringify(data));};
  try {
    if(req.headers.host!=="127.0.0.1:"+port)return reply(403,{error:"Endereço inválido."});
    const url=new URL(req.url,origin);
    if (req.method === "GET" && url.pathname === "/oauth/callback") {
      const cookie = String(req.headers.cookie || "").split(";").map(part=>part.trim()).find(part=>part.startsWith("finan-oauth="))?.slice(12);
      await oauth.callback(url.searchParams, cookie);
      res.writeHead(303, {"Location":"/#inteligencia","Set-Cookie":"finan-oauth=; HttpOnly; SameSite=Lax; Path=/oauth/; Max-Age=0"});
      return res.end();
    }
    if(url.pathname.startsWith("/api/")){
      if(req.headers.origin&&req.headers.origin!==origin)return reply(403,{error:"Origem inválida."});
      if(!auth(req))return reply(401,{error:"Informe a chave de acesso local."});
      if(req.method==="GET"&&url.pathname==="/api/status"){
        const v=store.read(),resources=require("./resources.cjs").snapshot(),limits=require("./resources.cjs").policy(v.settings,resources);return reply(200,{resources,rev:v.rev,lastImport:v.lastImport,agents:v.agents,jobs:v.jobs,alerts:v.alerts,drive:{...require("./oauth.cjs").publicStatus(v),provider:drive.providerFor(store),oauthConfigured:oauth.configured},learning:v.learning,custom:v.custom,forecasts:v.forecasts,settings:v.settings,chat:v.chat,reminders:v.reminders||[],files:Object.values(v.files).map(({candidate,...file})=>file),concurrency:limits.concurrency,memory:process.memoryUsage().rss});
      }
      if (req.method === "POST" && url.pathname === "/api/oauth/start") {
        const b = await body(req);
        if (!b.confirm) throw Error("Confirme o acesso mínimo aos arquivos autorizados no Drive.");
        const authorization = oauth.start();
        res.setHeader("Set-Cookie","finan-oauth="+authorization.cookie+"; HttpOnly; SameSite=Lax; Path=/oauth/; Max-Age=300");
        return reply(200, {url:authorization.url});
      }
      if (req.method === "POST" && url.pathname === "/api/oauth/disconnect") {
        const b=await body(req);if(!b.confirm)throw Error("Confirme a desconexão.");
        return reply(200, await oauth.disconnect());
      }
      if (req.method === "POST" && url.pathname === "/api/drive/folder") {
        const b=await body(req);if(!b.confirm)throw Error("Confirme a pasta.");
        return reply(200, await drive.selectFolder(store,b.id));
      }
      if(req.method==="GET"&&url.pathname==="/api/state"){const v=store.read();return reply(200,{state:v.state,rev:v.rev});}
      if(req.method==="POST"&&url.pathname==="/api/state"){
        const b=await body(req);
        if(!b.confirm||!b.state||b.state.versao!==3||!Array.isArray(b.state.arquivos)||!Array.isArray(b.state.manuais)||!b.state.cartoes||!b.state.edicoes)throw Error("Estado inválido ou confirmação ausente.");
        store.update(v=>{if(b.rev!==v.rev)throw Error("Conflito de versão. Revise as duas cópias.");operations.changeState(v,b.state);});return reply(200,{rev:store.read().rev});
      }
      if(req.method==="POST"&&url.pathname==="/api/learning/apply"){
        const b=await body(req);
        return reply(200,store.update(v=>operations.applyLearnedRule(v,b.id,!!b.confirm,b.rev)));
      }
      if(req.method==="POST"&&url.pathname==="/api/learning"){
        const b=await body(req);
        store.update(v=>{
          if(b.action==="settings"){const l=learning.init(v);if(["híbrido","diário","imediato"].includes(b.mode))l.mode=b.mode;l.paused=!!b.paused;if(b.sources)for(const source of learning.sources)if(typeof b.sources[source]==="boolean")l.sources[source]=b.sources[source];}
          else if(b.action==="record"){if(!b.confirm)throw Error("Confirme a memória.");learning.record(v,{source:"commands",agent:1,key:b.key,value:b.value,type:"preferências",explicit:true});}
          else if(b.action==="consolidate")learning.consolidate(v);
          else learning.change(v,b.id,b.action,b.value);
        });return reply(200,{learning:store.read().learning});
      }
      if(req.method === "POST" && url.pathname === "/api/reminders") {
        const b=await body(req);
        if(!b.confirm)throw Error("Confirme a alteração do lembrete.");
        store.update(v=>{
          if(b.action==="delete")v.reminders=(v.reminders||[]).filter(r=>r.id!==b.id);
          else require("./calendar.cjs").saveReminder(v,b);
        });
        return reply(200,{reminders:store.read().reminders});
      }
      if(req.method === "POST" && url.pathname === "/api/simulate") {
        const b=await body(req);
        if(!b.input || typeof b.input!=="object")throw Error("Informe os parâmetros da simulação.");
        return reply(200,require("./simulations.cjs").run(b.kind,b.input));
      }
      if(req.method==="POST"&&url.pathname==="/api/feedback"){
        const b=await body(req);
        if(typeof b.reference!=="string"||b.reference.length>120||typeof b.approved!=="boolean")throw Error("Feedback inválido.");
        store.update(v=>learning.record(v,{source:b.approved?"approved":"rejected",agent:1,reference:b.reference,key:"feedback:"+b.reference,value:{approved:b.approved,context:String(b.context||"").slice(0,300)},type:"episódica"}));
        return reply(200,{ok:true});
      }
      if(req.method==="POST"&&url.pathname==="/api/chat/clear"){
        const b=await body(req);if(!b.confirm)throw Error("Confirme a exclusão do histórico.");
        store.update(v=>{
          const references=new Set(v.chat.map(c=>c.id)),l=learning.init(v);
          const removed=l.events.filter(e=>e.source==="commands"&&references.has(e.reference));
          const ids=new Set(removed.map(e=>e.id)),consumed=new Set(l.events.slice(0,l.cursor).map(e=>e.id));
          l.events=l.events.filter(e=>!ids.has(e.id));
          l.cursor=l.events.filter(e=>consumed.has(e.id)).length;
          l.knowledge=l.knowledge.filter(k=>!k.evidence.some(id=>ids.has(id)));
          l.blocked.push(...removed.map(e=>e.key));v.chat=[];
        });return reply(200,{ok:true});
      }
      if(req.method==="POST"&&url.pathname==="/api/assistant"){
        const b=await body(req);if(!Number.isInteger(b.month)||b.month<22800||b.month>26400)throw Error("Mês inválido.");return reply(200,store.update(v=>operations.assistant(v,b.text,b.month,!!b.remember)));
      }
      if(req.method==="POST"&&url.pathname==="/api/cancel"){const b=await body(req);engine.cancel(b.id);return reply(200,{ok:true});}
      if(req.method==="POST"&&url.pathname==="/api/settings"){
        const b=await body(req);
        store.update(v=>{
          if(b.concurrency!==undefined){if(![1,2].includes(b.concurrency))throw Error("Limite permitido de 1 ou 2 tarefas.");v.settings.concurrency=b.concurrency;}
          if(typeof b.economic==="boolean")v.settings.economic=b.economic;
          if(b.driveMinutes!==undefined){if(!Number.isInteger(b.driveMinutes)||b.driveMinutes<15||b.driveMinutes>1440)throw Error("Intervalo entre 15 e 1440 minutos.");v.settings.driveMinutes=b.driveMinutes;}
          if(b.agent!==undefined){const a=v.agents.find(a=>a.id===b.agent);if(!a||a.id===10||a.id===2)throw Error("Configure a importação pelo intervalo do Drive. A pesquisa de preços exige um produto.");if(!Number.isInteger(b.minutes)||b.minutes<0||(b.minutes>0&&b.minutes<15))throw Error("Intervalo mínimo de 15 minutos.");a.minutes=b.minutes;}
        });return reply(200,{ok:true});
      }
      if(req.method==="POST"&&url.pathname==="/api/custom"){
        const b=await body(req);
        if(b.action==="preview")return reply(200,operations.previewCustom(store.read(),b.manifest));
        store.update(v=>{
          const old=v.custom.find(c=>c.id===b.id);
          if(b.action==="delete"){v.custom=v.custom.filter(c=>c.id!==b.id);return;}
          if(b.action==="pause"){if(!old)throw Error("Agente ausente.");old.paused=!!b.paused;return;}
          if(!b.confirm)throw Error("Confirme o manifesto após o teste.");
          const manifest=operations.customManifest(b.manifest);
          if(old)Object.assign(old,manifest);else {if(v.custom.length>=30)throw Error("Limite de agentes personalizados atingido.");v.custom.push({...manifest,id:require("node:crypto").randomUUID(),paused:false,last:null});}
        });return reply(200,{custom:store.read().custom});
      }
      if(req.method==="POST"&&url.pathname==="/api/custom/run"){
        const b=await body(req),c=store.read().custom.find(c=>c.id===b.id);
        if(!c||c.paused)throw Error("Agente ausente ou pausado.");
        return reply(202,{id:engine.enqueue(c.task,b.month,c.id)});
      }
      if(req.method==="POST"&&url.pathname==="/api/forecast"){
        const b=await body(req);return reply(200,store.update(v=>b.action==="freeze"?operations.freeze(v,b.month):operations.observe(v,b.id,b.actual,b.complete)));
      }
      if(req.method==="POST"&&url.pathname==="/api/files/review"){
        const b=await body(req);if(!b.confirm)throw Error("Confirme a revisão.");
        store.update(v=>{
          const f=v.files[b.id];if(!f||f.status!=="revisão")throw Error("Revisão ausente.");
          if(b.accept){v.state.arquivos=v.state.arquivos.filter(a=>a.nome!==f.previousName);v.state.arquivos.push(f.candidate);v.rev++;f.status="processado";}else f.status="rejeitado";
          delete f.candidate;
        });return reply(200,{ok:true});
      }
      if(req.method==="POST"&&url.pathname==="/api/run"){const b=await body(req);return reply(202,{id:engine.enqueue(b.agent,b.month,undefined,b.product)});}
      if(req.method==="POST"&&url.pathname==="/api/pause"){const b=await body(req);store.update(v=>{const a=v.agents.find(a=>a.id===b.agent);if(!a)throw Error("Agente inválido.");a.paused=!!b.paused;});return reply(200,{ok:true});}
      if(req.method==="POST"&&url.pathname==="/api/drive"){const b=await body(req);if(!b.confirm)throw Error("Confirme a alteração.");store.update(v=>{v.drive.enabled=!!b.enabled;});return reply(200,{ok:true});}
      if(req.method==="GET"&&url.pathname==="/api/report"){
        const month=Number(url.searchParams.get("month")),format=url.searchParams.get("format");
        if(!Number.isInteger(month)||month<22800||month>26400)throw Error("Período inválido.");
        const out=require("./reports.cjs").report(store.read(),month,format,url.searchParams.get("period")||"month",url.searchParams.get("start"));res.writeHead(200,{"Content-Type":out.type,"Content-Disposition":'attachment; filename="relatorio.'+format+'"'});return res.end(out.bytes);
      }
      if(req.method==="GET"&&url.pathname==="/api/backup"){res.writeHead(200,{"Content-Type":"application/octet-stream","Content-Disposition":'attachment; filename="finan-backup.enc"'});return res.end(store.backup());}
      return reply(404,{error:"Operação indisponível."});
    }
    if(req.method!=="GET")return reply(405,{error:"Método inválido."});
    const assets={"/": "index.html","/index.html":"index.html","/sw.js":"sw.js","/app/manifest.webmanifest":"app/manifest.webmanifest","/app/icon.svg":"app/icon.svg","/app/icon-192.png":"app/icon-192.png","/app/icon-512.png":"app/icon-512.png","/app/capi.png":"app/capi.png","/app/capi-avatar.png":"app/capi-avatar.png"};
    const file=assets[url.pathname];
    if(!file)return reply(404,{error:"Arquivo indisponível."});
    let data=fs.readFileSync(path.join(root,file));
    if(file==="index.html")data=Buffer.from(data.toString().replace("<body>","<body><script>window.FINAN_SERVER=true;</script>"));
    res.writeHead(200,{"Content-Type":file.endsWith(".html")?"text/html; charset=utf-8":file.endsWith(".png")?"image/png":file.endsWith(".svg")?"image/svg+xml":file.endsWith(".webmanifest")?"application/manifest+json":"application/javascript"});
    res.end(data);
  }catch(error){reply(400,{error:error.message});}
});
server.listen(port,"127.0.0.1",()=>console.log("Finan-as disponível em "+origin));
let lastLearningDay="";
const poll=setInterval(()=>{engine.tick();const day=new Date().toISOString().slice(0,10);if(day!==lastLearningDay&&!store.read().jobs.some(j=>j.status==="executando")&&!require("./resources.cjs").policy(store.read().settings,require("./resources.cjs").snapshot()).learningDeferred){store.update(v=>learning.consolidate(v));lastLearningDay=day;}const v=store.read();if(v.drive.enabled&&Date.now()>v.drive.nextRetry&&Date.now()-Date.parse(v.drive.lastRead||"1970-01-01")>v.settings.driveMinutes*60000&&!v.agents[1].paused)engine.enqueue(2);},60000);
function stop(){clearInterval(poll);server.close(()=>{store.close();process.exit(0);});}
process.on("SIGTERM",stop);process.on("SIGINT",stop);
