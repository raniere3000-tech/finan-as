const test=require("node:test"),assert=require("node:assert/strict"),c=require("node:crypto"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),https=require("node:https"),http=require("node:http"),{spawn,execFileSync}=require("node:child_process");
const {createSessions,canonical,identityMessage,SITE,writePrivate}=require("../server/session.cjs");
function fixture(){
 const home=fs.mkdtempSync(path.join(os.tmpdir(),"finan-session-"));let now=Date.now();const master="a".repeat(64),sessions=createSessions({home,master,port:8793,clock:()=>now});
 const keys=c.generateKeyPairSync("ec",{namedCurve:"prime256v1"}),req={method:"POST",url:"/api/session",headers:{host:"127.0.0.1:8793",authorization:"Bearer "+master},socket:{remoteAddress:"127.0.0.1"}};
 const pair=sessions.pair(req,{publicKey:keys.publicKey.export({format:"jwk"}),name:"Dispositivo fictício",remember:true});assert.equal(pair.status,201);
 function request(target="/api/status",body=Buffer.alloc(0),remote=false){
  const challenge=c.randomBytes(16).toString("hex"),r={method:body.length?"POST":"GET",url:target,headers:{host:"127.0.0.1:8793",...(remote?{origin:SITE,"x-forwarded-proto":"https","cf-connecting-ip":"192.0.2.1"}:{})},socket:{remoteAddress:"127.0.0.1"}},meta=sessions.metadata(r,challenge),time=String(now),nonce=c.randomBytes(16).toString("hex");
  Object.assign(r.headers,{authorization:"FinanSession "+pair.session,"x-finan-time":time,"x-finan-nonce":nonce,"x-finan-epoch":meta.epoch,"x-finan-audience":meta.audience,"x-finan-proof":c.sign("sha256",Buffer.from(canonical(r.method,target,meta.audience,meta.epoch,time,nonce,body)),{key:keys.privateKey,dsaEncoding:"ieee-p1363"}).toString("base64url")});return r;
 }
 return {home,master,sessions,keys,pair,request,now,setNow:n=>{now=n;},cleanup:()=>fs.rmSync(home,{recursive:true,force:true})};
}
test("Sessões vinculam dispositivo, conteúdo, caminho, nonce, prazo e revogação",()=>{
 const f=fixture();try{
  const req=f.request();assert.equal(f.sessions.authorize(req).id,f.pair.id);assert.equal(f.sessions.authorize(req).status,401);
  const body=Buffer.from('{"confirm":true}'),changed=f.request("/api/state",body);assert.equal(f.sessions.authorize(changed,Buffer.from("outro")).status,401);
  const pathChanged=f.request();pathChanged.url="/api/backup";assert.equal(f.sessions.authorize(pathChanged).status,401);
  const old=f.request();f.setNow(f.now+91000);assert.equal(f.sessions.authorize(old).status,401);
  const valid=f.request();assert.equal(f.sessions.authorize(valid).id,f.pair.id);f.sessions.revoke(f.pair.id);assert.equal(f.sessions.authorize(f.request()).status,401);
  const saved=fs.readFileSync(path.join(f.home,"device-auth.json"),"utf8");assert(!saved.includes(f.pair.session));assert(!saved.includes(f.master));
 }finally{f.cleanup();}
});
test("Reinício preserva sessões e invalida provas da época anterior",()=>{
 const f=fixture();try{const old=f.request(),restarted=createSessions({home:f.home,master:f.master,port:8793});assert.equal(restarted.authorize(old).code,"EPOCH_CHANGED");restarted.revoke(f.pair.id);const again=createSessions({home:f.home,master:f.master,port:8793});assert.equal(again.devices()[0].revoked,true);}finally{f.cleanup();}
});
test("CORS, HTTPS obrigatório, identidade assinada, expiração e limitação de tentativas",()=>{
 const f=fixture();try{
  const headers={},res={setHeader:(k,v)=>headers[k]=v},bad={headers:{host:"127.0.0.1:8793",origin:"https://evil.example"},method:"GET"};assert.equal(f.sessions.cors(bad,res).status,403);assert(!headers["Access-Control-Allow-Origin"]);
  const remote={headers:{host:"127.0.0.1:8793",origin:SITE,"x-forwarded-proto":"https"},method:"GET"};assert.equal(f.sessions.cors(remote,res).status,403);
  writePrivate(path.join(f.home,"remote.json"),{enabled:true,publicOrigin:"https://ficticio.trycloudflare.com"});assert.equal(f.sessions.cors(remote,res),null);assert.equal(headers["Access-Control-Allow-Origin"],SITE);
  remote.headers["x-forwarded-proto"]="http";assert.equal(f.sessions.cors(remote,res).status,403);
  const challenge="f".repeat(32),meta=f.sessions.metadata({headers:{}},challenge);assert(c.verify("sha256",Buffer.from(identityMessage(meta,challenge)),{key:c.createPublicKey({key:meta.publicKey,format:"jwk"}),dsaEncoding:"ieee-p1363"},Buffer.from(meta.proof,"base64url")));
  assert(!c.verify("sha256",Buffer.from(identityMessage(meta,"e".repeat(32))),{key:c.createPublicKey({key:meta.publicKey,format:"jwk"}),dsaEncoding:"ieee-p1363"},Buffer.from(meta.proof,"base64url")));
  f.setNow(f.now+91*86400000);assert.equal(f.sessions.authorize(f.request()).status,401);
  let result;for(let n=0;n<12;n++)result=f.sessions.pair({headers:{authorization:"Bearer errado"},socket:{}},{});assert.equal(result.status,429);
 }finally{f.cleanup();}
});
test("HTTPS remoto: autenticação, CORS e comando de validação usam somente dados fictícios",async()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),"finan-remote-http-")),port=18803,tlsPort=18804,origin="https://127.0.0.1:"+tlsPort;
 const keyFile=path.join(home,"tls.key"),certFile=path.join(home,"tls.crt");execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-keyout",keyFile,"-out",certFile,"-days","1","-subj","/CN=127.0.0.1"],{stdio:"ignore"});
 writePrivate(path.join(home,"remote.json"),{enabled:true,publicOrigin:origin});
 const child=spawn(process.execPath,["server/http.cjs"],{cwd:path.join(__dirname,".."),env:{...process.env,FINAN_HOME:home,FINAN_PORT:String(port)},stdio:["ignore","pipe","pipe"]});let proxy;
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Servidor não iniciou")),5000);child.stdout.once("data",()=>{clearTimeout(timer);resolve();});child.once("error",reject);});
  proxy=https.createServer({key:fs.readFileSync(keyFile),cert:fs.readFileSync(certFile)},(req,res)=>{const p=http.request({hostname:"127.0.0.1",port,path:req.url,method:req.method,headers:{...req.headers,host:"127.0.0.1:"+port,"x-forwarded-proto":"https","cf-connecting-ip":"192.0.2.2"}},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});req.pipe(p);p.on("error",()=>{res.writeHead(502);res.end();});});await new Promise(resolve=>proxy.listen(tlsPort,"127.0.0.1",resolve));
  const request=(target,options={})=>new Promise((resolve,reject)=>{const r=https.request(origin+target,{...options,rejectUnauthorized:false},res=>{const chunks=[];res.on("data",x=>chunks.push(x));res.on("end",()=>resolve({status:res.statusCode,headers:res.headers,text:Buffer.concat(chunks).toString()}));});r.on("error",reject);if(options.body)r.write(options.body);r.end();});
  assert.equal((await request("/api/state",{headers:{Origin:SITE}})).status,401);
  assert.equal((await request("/api/state",{headers:{Origin:"https://evil.example"}})).status,403);
  const pre=await request("/api/state",{method:"OPTIONS",headers:{Origin:SITE,"Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"authorization,content-type,x-finan-proof"}});assert.equal(pre.status,204);assert.equal(pre.headers["access-control-allow-origin"],SITE);assert(!pre.headers["access-control-allow-credentials"]);
  const master=fs.readFileSync(path.join(home,"access.key"),"utf8").trim(),keys=c.generateKeyPairSync("ec",{namedCurve:"prime256v1"});
  assert.equal((await request("/api/state",{headers:{Origin:SITE,Authorization:"Bearer "+master}})).status,401);
  const pair=await request("/api/session",{method:"POST",headers:{Origin:SITE,Authorization:"Bearer "+master,"Content-Type":"application/json"},body:JSON.stringify({name:"TLS fictício",remember:true,publicKey:keys.publicKey.export({format:"jwk"})})});assert.equal(pair.status,201);const device=JSON.parse(pair.text);
  const metadata=JSON.parse((await request("/api/connection?challenge="+"f".repeat(32),{headers:{Origin:SITE}})).text);
  function signed(target,method="GET",body=""){
   const time=String(Date.now()),nonce=c.randomBytes(16).toString("hex");return {method,body,headers:{Origin:SITE,Authorization:"FinanSession "+device.session,"Content-Type":"application/json","X-Finan-Time":time,"X-Finan-Nonce":nonce,"X-Finan-Epoch":metadata.epoch,"X-Finan-Audience":origin,"X-Finan-Proof":c.sign("sha256",Buffer.from(canonical(method,target,origin,metadata.epoch,time,nonce,Buffer.from(body))),{key:keys.privateKey,dsaEncoding:"ieee-p1363"}).toString("base64url")}};
  }
  const first=signed("/api/security/check");assert.equal((await request("/api/security/check",first)).status,200);assert.equal((await request("/api/security/check",first)).status,401);
  assert.equal((await request("/api/devices",signed("/api/devices"))).status,200);
  assert.equal((await request("/api/devices/revoke",signed("/api/devices/revoke","POST",JSON.stringify({id:device.id,confirm:true})))).status,200);
  assert.equal((await request("/api/state",signed("/api/state"))).status,401);
  await new Promise((resolve,reject)=>{const check=spawn(process.execPath,["server/tunnel.cjs","check"],{cwd:path.join(__dirname,".."),env:{...process.env,FINAN_HOME:home,FINAN_PORT:String(port)},stdio:"ignore"});check.once("exit",code=>code===0?resolve():reject(Error("Preflight falhou")));});
 }finally{await new Promise(resolve=>proxy?proxy.close(resolve):resolve());const exited=new Promise(r=>child.once("exit",r));child.kill("SIGTERM");await exited;fs.rmSync(home,{recursive:true,force:true});}
});
test('Uso autenticado não consome o limite de falhas; permanecem 600 chamadas por dispositivo e bloqueio de provas abusivas',()=>{const f=fixture();try{for(let n=0;n<600;n++)assert.equal(f.sessions.authorize(f.request()).id,f.pair.id);assert.equal(f.sessions.authorize(f.request()).status,429);f.setNow(f.now+60001);for(let n=0;n<120;n++){const req=f.request();req.headers['x-finan-proof']='A'.repeat(86);assert.equal(f.sessions.authorize(req).status,401);}const req=f.request();req.headers['x-finan-proof']='A'.repeat(86);assert.equal(f.sessions.authorize(req).status,429);f.setNow(f.now+120002);assert.equal(f.sessions.authorize(f.request()).id,f.pair.id);}finally{f.cleanup();}});
test("Aparelho lembrado não pede autorização de novo enquanto for usado (renova a cada uso)",()=>{
 const f=fixture();try{
  let t=f.now;for(let i=0;i<6;i++){t+=80*86400000;f.setNow(t);assert.equal(f.sessions.authorize(f.request()).id,f.pair.id,"uso "+(i+1)+" após 80 dias");}
  f.setNow(t+91*86400000);assert.equal(f.sessions.authorize(f.request()).status,401);
 }finally{f.cleanup();}
});
