const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),{spawn}=require("node:child_process");
const vault=require("./store.cjs"),{readPrivate,writePrivate,remoteURL,canonical,identityMessage,SITE,PAGE}=require("./session.cjs");
const retry=require("./tunnel-retry.cjs");
const stateFile=path.join(vault.home,"tunnel-state.json"),policyFile=path.join(vault.home,"remote.json"),script=__filename,port=Number(process.env.FINAN_PORT||8793),local="http://127.0.0.1:"+port;
function alive(state){
 if(!Number.isInteger(state?.pid)||!state.instance)return false;
 try{process.kill(state.pid,0);const args=fs.readFileSync("/proc/"+state.pid+"/cmdline","utf8").split("\0");return args.includes(script)&&args.includes("worker")&&args.includes(state.instance);}catch(e){if(["ENOENT","ESRCH"].includes(e.code))return false;throw e;}
}
function childAlive(state){
 if(!Number.isInteger(state?.childPid)||!state.instance)return false;
 try{process.kill(state.childPid,0);const args=fs.readFileSync("/proc/"+state.childPid+"/cmdline","utf8").split("\0");return args.includes(path.join(vault.home,"tunnel-"+state.instance+".yml"))&&args.includes(local)&&args.includes("tunnel");}catch(e){if(["ENOENT","ESRCH"].includes(e.code))return false;throw e;}
}
let activeAbort=null;
async function get(base,target,options={}){const timeout=AbortSignal.timeout(15000);return fetch(base+target,{...options,redirect:"error",signal:activeAbort?AbortSignal.any([timeout,activeAbort.signal]):timeout});}
async function identity(base,remote=false){
 const challenge=crypto.randomBytes(16).toString("hex"),r=await get(base,"/api/connection?challenge="+challenge,{headers:remote?{Origin:SITE}:{}});retry.response(r);if(!r.ok)throw Error("Servidor indisponível para a validação (HTTP "+r.status+").");
 const meta=await r.json();if(meta.protocol!==1||meta.audience!==base||!crypto.verify("sha256",Buffer.from(identityMessage(meta,challenge)),{key:crypto.createPublicKey({key:meta.publicKey,format:"jwk"}),dsaEncoding:"ieee-p1363"},Buffer.from(meta.proof,"base64url")))throw Error("O servidor não confirmou sua identidade.");return meta;
}
async function preflight(){
 let meta;try{meta=await identity(local);}catch(error){if(error.cause?.code==="ECONNREFUSED")throw new Error("Servidor Finan-as indisponível em "+local+". Inicie o servidor e valide o HTTP local antes de iniciar o túnel.",{cause:error});throw error;}
 const pinned=readPrivate(path.join(vault.home,"device-auth.json"),null);
 if(!pinned||pinned.serverId!==meta.serverId||JSON.stringify(pinned.publicKey)!==JSON.stringify(meta.publicKey))throw Error("O servidor local não corresponde à identidade privada do Finan-as.");
 const privateR=await get(local,"/api/security/check",{headers:{Authorization:"Bearer "+vault.secret(vault.authPath)}});if(!privateR.ok||(await privateR.json()).serverId!==meta.serverId)throw Error("A chave local não autenticou este servidor.");
 if((await get(local,"/api/security/check")).status!==401)throw Error("O servidor não bloqueou acesso anônimo.");
 const bad=await get(local,"/api/status",{method:"OPTIONS",headers:{Origin:"https://origem-invalida.example","Access-Control-Request-Method":"GET"}});if(bad.status!==403||bad.headers.has("access-control-allow-origin"))throw Error("A origem não autorizada foi aceita.");
 const cors=await get(local,"/api/status",{method:"OPTIONS",headers:{Origin:SITE,"Access-Control-Request-Method":"GET","Access-Control-Request-Headers":"authorization,x-finan-proof,x-finan-time,x-finan-nonce,x-finan-epoch,x-finan-audience"}});
 if(cors.status!==204||cors.headers.get("access-control-allow-origin")!==SITE)throw Error("CORS autorizado não foi validado.");return meta;
}
async function publicCheck(url,expected){
 const meta=await identity(url,true);if(meta.serverId!==expected.serverId||JSON.stringify(meta.publicKey)!==JSON.stringify(expected.publicKey))throw Error("O túnel aponta para outro servidor.");
 const anonymous=retry.response(await get(url,"/api/security/check",{headers:{Origin:SITE}}));if(anonymous.status!==401||anonymous.headers.get("access-control-allow-origin")!==SITE)throw Error("O túnel não protegeu a API anônima.");
 const denied=retry.response(await get(url,"/api/status",{headers:{Origin:"https://origem-invalida.example"}}));if(denied.status!==403)throw Error("O túnel aceitou origem indevida.");
 const keys=crypto.generateKeyPairSync("ec",{namedCurve:"prime256v1"});
 // A chave original passa somente pelo loopback. A sessão temporária fica vinculada à origem da interface.
 const pairR=await get(local,"/api/session",{method:"POST",headers:{Origin:SITE,"X-Forwarded-Proto":"https",Authorization:"Bearer "+vault.secret(vault.authPath),"Content-Type":"application/json"},body:JSON.stringify({name:"Validação temporária do túnel",remember:false,validationToken:readPrivate(policyFile,{}).validationToken,publicKey:keys.publicKey.export({format:"jwk"})})});
 if(!pairR.ok)throw Error("Não foi possível criar a sessão de validação.");const paired=await pairR.json();
 async function signed(base,target,method="GET",body){const bytes=body?Buffer.from(JSON.stringify(body)):Buffer.alloc(0),time=String(Date.now()),nonce=crypto.randomBytes(16).toString("hex"),headers={Origin:SITE,"X-Forwarded-Proto":"https",Authorization:"FinanSession "+paired.session,"X-Finan-Time":time,"X-Finan-Nonce":nonce,"X-Finan-Epoch":meta.epoch,"X-Finan-Audience":url,"X-Finan-Proof":crypto.sign("sha256",Buffer.from(canonical(method,target,url,meta.epoch,time,nonce,bytes)),{key:keys.privateKey,dsaEncoding:"ieee-p1363"}).toString("base64url"),"Content-Type":"application/json"};return get(base,target,{method,headers,body:body?bytes:undefined});}
 try{const valid=retry.response(await signed(url,"/api/security/check"));if(!valid.ok||(await valid.json()).serverId!==expected.serverId)throw Error("A autenticação remota não passou na validação.");}
 finally{const revoked=await signed(local,"/api/devices/revoke","POST",{id:paired.id,confirm:true});if(!revoked.ok)throw Error("A sessão temporária não foi revogada.");}
}
function policy(enabled,publicOrigin=null,extra={}){writePrivate(policyFile,{enabled,publicOrigin,...extra});}
async function worker(instance){
 activeAbort=new AbortController();
 let child,finishing=false;
 function stop(message){if(finishing)return;finishing=true;activeAbort.abort();policy(false);const state=readPrivate(stateFile,{});if(state.instance===instance)writePrivate(stateFile,{...state,status:message||"parado",url:null});if(child)child.kill("SIGTERM");}
 process.on("SIGTERM",()=>stop("parado"));process.on("SIGINT",()=>stop("parado"));
 try{
  const expected=await preflight();policy(false);
  const config=path.join(vault.home,"tunnel-"+instance+".yml");fs.writeFileSync(config,"{}\n",{mode:0o600});
  const args=["tunnel","--config",config,"--url",local,"--http-host-header","127.0.0.1:"+port,"--no-autoupdate","--metrics","127.0.0.1:0"];
  child=spawn(process.env.FINAN_CLOUDFLARED||"cloudflared",args,{stdio:["ignore","pipe","pipe"]});
  writePrivate(stateFile,{pid:process.pid,instance,childPid:child.pid||null,status:"validando",url:null});
  const candidate=await new Promise((resolve,reject)=>{
   let output="";const timer=setTimeout(()=>reject(Error("O túnel não forneceu um endereço em 45 segundos.")),45000);
   const read=chunk=>{output=(output+String(chunk)).slice(-8000);const url=output.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/);if(url){clearTimeout(timer);resolve(remoteURL(url[0]));}};
   child.stdout.on("data",read);child.stderr.on("data",read);child.once("error",e=>{clearTimeout(timer);reject(e);});child.once("exit",()=>{clearTimeout(timer);reject(Error("Cloudflared encerrou antes de validar."));});
  });
  if(finishing)return;
  policy(true,candidate,{validating:true,validationToken:crypto.randomBytes(32).toString("hex")});
  await retry.validate(()=>publicCheck(candidate,expected),{signal:activeAbort.signal,record:event=>{
   const current=readPrivate(stateFile,{});if(current.instance!==instance)throw Error("Instância de túnel substituída.");
   writePrivate(stateFile,{...current,attempt:event.attempt,validation:event,history:[...(current.history||[]),event].slice(-24)});
   console.error(JSON.stringify({event:"tunnel-validation",...event}));
  }});
  policy(true,candidate);
  if(finishing)return;
  writePrivate(stateFile,{pid:process.pid,instance,childPid:child.pid,status:"validado",url:candidate,serverId:expected.serverId,validatedAt:new Date().toISOString(),history:readPrivate(stateFile,{}).history||[]});
  child.once("exit",()=>stop("túnel encerrado"));
  if(child.exitCode!==null||child.signalCode!==null)stop("túnel encerrado");
 }catch(e){stop("falha: "+(e.code==="ENOENT"?"Instale cloudflared no Termux.":e.message));process.exitCode=1;}
}
async function main(){
 const command=process.argv[2]||"status";vault.setup();
 if(command==="worker"){await worker(process.argv[3]);return;}
 if(command==="check"){await preflight();console.log("Autenticação local, identidade, bloqueio anônimo e CORS aprovados. O túnel ainda não foi iniciado.");return;}
 let state=readPrivate(stateFile,{});
 if(command==="status"){console.log(alive(state)?JSON.stringify({status:state.status,url:state.url||null,interface:PAGE,validatedAt:state.validatedAt||null,attempt:state.attempt||null,lastValidation:state.validation||null}):childAlive(state)?"Processo órfão do Finan-as detectado. Execute stop.":state.status&&state.status.startsWith("falha:")?JSON.stringify({status:state.status,url:null}):"Túnel Finan-as parado.");return;}
 if(command==="stop"){
  if(alive(state)){process.kill(state.pid,"SIGTERM");for(let n=0;n<50&&alive(state);n++)await new Promise(r=>setTimeout(r,100));if(alive(state))throw Error("O túnel ainda está encerrando. Consulte o estado novamente.");}
  if(childAlive(state)){process.kill(state.childPid,"SIGTERM");for(let n=0;n<50&&childAlive(state);n++)await new Promise(r=>setTimeout(r,100));if(childAlive(state))throw Error("Cloudflared ainda está encerrando.");}
  policy(false);console.log("Túnel Finan-as encerrado. Outros túneis foram preservados.");return;
 }
 if(command!=="start")throw Error("Use check, start, status ou stop.");
 if(childAlive(state)&&!alive(state))throw Error("Encerre o processo órfão com stop antes de iniciar outro túnel.");
 if(alive(state)){console.log("Túnel Finan-as já está em execução. Use status.");return;}
 const lockFile=path.join(vault.home,"tunnel-start.lock"),lock=fs.openSync(lockFile,"wx",0o600);
 try{
  await preflight();const instance=crypto.randomBytes(16).toString("hex");
  writePrivate(stateFile,{status:"iniciando",instance,pid:null});
  const log=fs.openSync(path.join(vault.home,"tunnel.log"),"a",0o600);
  let child;try{child=spawn(process.execPath,[script,"worker",instance],{detached:true,stdio:["ignore",log,log],env:process.env});}finally{fs.closeSync(log);}
  await new Promise((resolve,reject)=>{child.once("spawn",resolve);child.once("error",reject);});child.unref();writePrivate(stateFile,{status:"iniciando",instance,pid:child.pid});
  console.log("Túnel independente iniciando. Consulte: node server/tunnel.cjs status. O endereço só aparece após a validação remota.");
 }finally{fs.closeSync(lock);fs.unlinkSync(lockFile);}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={preflight,publicCheck,alive,childAlive};
