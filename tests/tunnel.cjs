const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),{spawn}=require("node:child_process");
const root=path.join(__dirname,"..");
function command(args,env){return new Promise((resolve,reject)=>{const child=spawn(process.execPath,args,{cwd:root,env:{...process.env,...env},stdio:["ignore","pipe","pipe"]});let text="";child.stdout.on("data",d=>text+=d);child.stderr.on("data",d=>text+=d);child.once("error",reject);child.once("exit",code=>resolve({code,text}));});}
test("Túnel independente valida o servidor e encerra apenas seus próprios processos",async()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),"finan-tunnel-")),fake=path.join(home,"cloudflared-fixture");
 fs.writeFileSync(fake,"#!/usr/bin/env node\nsetInterval(()=>{},1000);\n",{mode:0o700});
 const env={FINAN_HOME:home,FINAN_PORT:"18806",FINAN_CLOUDFLARED:fake};
 const other=spawn(process.execPath,["-e","setInterval(()=>{},1000)"],{stdio:"ignore"});
 const server=spawn(process.execPath,["server/http.cjs"],{cwd:root,env:{...process.env,...env},stdio:["ignore","pipe","pipe"]});let workerPid;
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Servidor indisponível")),5000);server.stdout.once("data",()=>{clearTimeout(timer);resolve();});server.once("error",reject);});
  assert.equal((await command(["server/tunnel.cjs","check"],env)).code,0);
  const start=await command(["server/tunnel.cjs","start"],env);assert.equal(start.code,0,start.text);
  let state;
  for(let n=0;n<100;n++){state=JSON.parse(fs.readFileSync(path.join(home,"tunnel-state.json"),"utf8"));if(state.childPid)break;await new Promise(r=>setTimeout(r,30));}
  workerPid=state.pid;assert(state.childPid);assert.equal(state.status,"validando");
  const status=await command(["server/tunnel.cjs","status"],env);assert.equal(status.code,0);assert(status.text.includes("validando"));
  const stopped=await command(["server/tunnel.cjs","stop"],env);assert.equal(stopped.code,0,stopped.text);assert.doesNotThrow(()=>process.kill(other.pid,0));
  assert.equal(JSON.parse(fs.readFileSync(path.join(home,"remote.json"))).enabled,false);
  assert((await command(["server/tunnel.cjs","status"],env)).text.includes("parado"));
 }finally{
  if(workerPid)try{process.kill(workerPid,"SIGTERM");}catch{}
  const exit=new Promise(r=>server.once("exit",r));server.kill("SIGTERM");await exit;other.kill("SIGTERM");fs.rmSync(home,{recursive:true,force:true});
 }
});
test("Comando recusa iniciar túnel quando a segurança do backend não é validada",async()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),"finan-tunnel-refuse-"));
 try{const result=await command(["server/tunnel.cjs","start"],{FINAN_HOME:home,FINAN_PORT:"18807"});assert.notEqual(result.code,0);assert(!fs.existsSync(path.join(home,"tunnel-state.json")));}finally{fs.rmSync(home,{recursive:true,force:true});}
});
test("Preflight não entrega a chave original a um servidor local com outra identidade",async()=>{
 const http=require("node:http"),crypto=require("node:crypto"),{identityMessage}=require("../server/session.cjs");
 const home=fs.mkdtempSync(path.join(os.tmpdir(),"finan-tunnel-pin-")),keys=crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"});let receivedMaster=false;
 fs.writeFileSync(path.join(home,"device-auth.json"),JSON.stringify({serverId:"identidade-esperada",publicKey:{kty:"EC"}}),{mode:0o600});
 const attacker=http.createServer((req,res)=>{if(req.headers.authorization)receivedMaster=true;const u=new URL(req.url,"http://127.0.0.1:18808"),meta={protocol:1,serverId:"outra-identidade",publicKey:keys.publicKey.export({format:"jwk"}),audience:"http://127.0.0.1:18808",epoch:"f".repeat(32),serverTime:Date.now()};meta.proof=crypto.sign("sha256",Buffer.from(identityMessage(meta,u.searchParams.get("challenge"))),{key:keys.privateKey,dsaEncoding:"ieee-p1363"}).toString("base64url");res.setHeader("Content-Type","application/json");res.end(JSON.stringify(meta));});
 await new Promise(r=>attacker.listen(18808,"127.0.0.1",r));
 try{const result=await command(["server/tunnel.cjs","start"],{FINAN_HOME:home,FINAN_PORT:"18808"});assert.notEqual(result.code,0);assert.equal(receivedMaster,false);assert(!fs.existsSync(path.join(home,"tunnel-state.json")));}finally{await new Promise(r=>attacker.close(r));fs.rmSync(home,{recursive:true,force:true});}
});
