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
store.update(v=>learning.init(v));
const port=Number(process.env.FINAN_PORT||8793);
const origin="http://127.0.0.1:"+port;
const token=vault.secret(vault.authPath);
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
    if(url.pathname.startsWith("/api/")){
      if(req.headers.origin&&req.headers.origin!==origin)return reply(403,{error:"Origem inválida."});
      if(!auth(req))return reply(401,{error:"Informe a chave de acesso local."});
      if(req.method==="GET"&&url.pathname==="/api/status"){
        const v=store.read();return reply(200,{rev:v.rev,lastImport:v.lastImport,agents:v.agents,jobs:v.jobs,alerts:v.alerts,drive:{...v.drive,provider:require("./drive.cjs").provider},learning:v.learning,concurrency:1,memory:process.memoryUsage().rss});
      }
      if(req.method==="GET"&&url.pathname==="/api/state"){const v=store.read();return reply(200,{state:v.state,rev:v.rev});}
      if(req.method==="POST"&&url.pathname==="/api/state"){
        const b=await body(req);
        if(!b.confirm||!b.state||b.state.versao!==3||!Array.isArray(b.state.arquivos)||!Array.isArray(b.state.manuais)||!b.state.cartoes||!b.state.edicoes)throw Error("Estado inválido ou confirmação ausente.");
        store.update(v=>{if(b.rev!==v.rev)throw Error("Conflito de versão. Revise as duas cópias.");v.state=b.state;v.rev++;});return reply(200,{rev:store.read().rev});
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
      if(req.method==="POST"&&url.pathname==="/api/run"){const b=await body(req);return reply(202,{id:engine.enqueue(b.agent,b.month)});}
      if(req.method==="POST"&&url.pathname==="/api/pause"){const b=await body(req);store.update(v=>{const a=v.agents.find(a=>a.id===b.agent);if(!a)throw Error("Agente inválido.");a.paused=!!b.paused;});return reply(200,{ok:true});}
      if(req.method==="POST"&&url.pathname==="/api/drive"){const b=await body(req);if(!b.confirm)throw Error("Confirme a alteração.");store.update(v=>{v.drive.enabled=!!b.enabled;});return reply(200,{ok:true});}
      if(req.method==="GET"&&url.pathname==="/api/report"){
        const month=Number(url.searchParams.get("month")),format=url.searchParams.get("format");
        if(!Number.isInteger(month)||month<22800||month>26400)throw Error("Período inválido.");
        const out=require("./reports.cjs").report(store.read(),month,format);res.writeHead(200,{"Content-Type":out.type,"Content-Disposition":'attachment; filename="relatorio.'+format+'"'});return res.end(out.bytes);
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
const poll=setInterval(()=>{const day=new Date().toISOString().slice(0,10);if(day!==lastLearningDay&&!store.read().jobs.some(j=>j.status==="executando")){store.update(v=>learning.consolidate(v));lastLearningDay=day;}const v=store.read();if(v.drive.enabled&&Date.now()>v.drive.nextRetry&&Date.now()-Date.parse(v.drive.lastRead||"1970-01-01")>900000)engine.enqueue(2);},60000);
function stop(){clearInterval(poll);server.close(()=>{store.close();process.exit(0);});}
process.on("SIGTERM",stop);process.on("SIGINT",stop);
