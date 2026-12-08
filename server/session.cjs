const fs=require("node:fs"),path=require("node:path"),c=require("node:crypto");
const SITE="https://raniere3000-tech.github.io",PAGE=SITE+"/finan-as/";
// Aparelho "lembrado": vale 1 ano e se renova a cada uso; só cai se ficar 90 dias sem conectar ou for revogado.
const REMEMBER_MAX=365*86400000,REMEMBER_IDLE=90*86400000;
const hash=value=>c.createHash("sha256").update(value).digest("hex");
const equal=(a,b)=>{const x=Buffer.from(String(a)),y=Buffer.from(String(b));return x.length===y.length&&c.timingSafeEqual(x,y);};
function readPrivate(file,fallback){
 try{const stat=fs.lstatSync(file);if(!stat.isFile()||(stat.mode&0o077))throw Error("Proteja as permissões da configuração privada.");return JSON.parse(fs.readFileSync(file,"utf8"));}catch(e){if(e.code==="ENOENT")return fallback;throw e;}
}
function writePrivate(file,value){
 const temp=file+".tmp-"+c.randomBytes(8).toString("hex");
 const fd=fs.openSync(temp,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify(value));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}fs.renameSync(temp,file);const dir=fs.openSync(path.dirname(file),'r');try{fs.fsyncSync(dir);}finally{fs.closeSync(dir);}
}
function remoteURL(value){
 const url=new URL(value);if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.pathname!=="/"||url.port||!url.hostname.includes(".")||/^(localhost|127\.|0\.|\[|.*\.local$)/.test(url.hostname))throw Error("Informe somente a origem HTTPS do túnel.");return url.origin;
}
function canonical(method,target,audience,epoch,time,nonce,bytes){return ["finan-request-v1",method,target,audience,epoch,time,nonce,hash(bytes)].join("\n");}
function identityMessage(meta,challenge){return ["finan-server-v1",challenge,meta.serverId,meta.audience,meta.epoch,meta.serverTime].join("\n");}
function createSessions({home,master,port,clock=Date.now,authenticate=null,isUserActive=()=>true,identifyUser=()=>null}){
 const file=path.join(home,"device-auth.json"),remoteFile=path.join(home,"remote.json"),local="http://127.0.0.1:"+port;
 let data=readPrivate(file,null);
 if(!data){const keys=c.generateKeyPairSync("ec",{namedCurve:"prime256v1"});data={serverId:c.randomUUID(),publicKey:keys.publicKey.export({format:"jwk"}),privateKey:keys.privateKey.export({format:"pem",type:"pkcs8"}),devices:[]};writePrivate(file,data);}
 const privateKey=c.createPrivateKey(data.privateKey),epoch=c.randomBytes(16).toString("hex"),nonces=new Map(),buckets=new Map();
 const masterValue=()=>typeof master==="function"?master():master;
 const authState=require('./auth-state.cjs').create(home);
 if(authState.created){for(const d of data.devices)if(!d.authGeneration){d.authGeneration=authState.generation();d.masterGeneration=hash(masterValue());d.userGeneration=authState.userGeneration(d.userId||'owner');}writePrivate(file,data);}
 function validDevice(d){return !!d&&!d.revoked&&!authState.isRevoked(d.id)&&d.authGeneration===authState.generation()&&d.masterGeneration===hash(masterValue())&&d.userGeneration===authState.userGeneration(d.userId||'owner');}
 function sync(){data=readPrivate(file,data);}
 const policy=()=>readPrivate(remoteFile,{enabled:false,publicOrigin:null});
 function rate(key,limit,window=60000){
  const now=clock();if(buckets.size>2048)for(const [k,b] of buckets)if(b.until<=now)buckets.delete(k);
  if(!buckets.has(key)&&buckets.size>=4096)return false;
  let row=buckets.get(key);if(!row||row.until<=now){row={count:0,until:now+window};buckets.set(key,row);}return ++row.count<=limit;
 }
 function context(req){
  const proxied=!!(req.headers["cf-ray"]||req.headers["cf-connecting-ip"]||req.headers["x-forwarded-proto"]);
  const remote=proxied||req.headers.origin===SITE,p=policy();
  return {remote,proxied,enabled:!!p.enabled,origin:req.headers.origin||local,audience:remote?p.publicOrigin:local,ip:hash(proxied?String(req.headers["cf-connecting-ip"]||"proxy"):String(req.socket?.remoteAddress||"local")),tls:req.headers["x-forwarded-proto"]==="https"};
 }
 function transport(ctx){return !ctx.remote||(ctx.enabled&&ctx.tls&&!!ctx.audience);}
 function cors(req,res){
  const ctx=context(req),origin=req.headers.origin;
  if(req.headers.host!=="127.0.0.1:"+port)return {status:403,error:"Endereço não autorizado."};
  if(origin&&origin!==local&&origin!==SITE)return {status:403,error:"Origem não autorizada."};
  if(origin===SITE){res.setHeader("Access-Control-Allow-Origin",SITE);res.setHeader("Vary","Origin");res.setHeader("Access-Control-Expose-Headers","Retry-After");}
  if(!rate("all:"+ctx.ip,1200))return {status:429,error:"Muitas solicitações. Aguarde."};
  if(req.method==="OPTIONS"){
   const allowed=new Set(["authorization","content-type","x-finan-time","x-finan-nonce","x-finan-proof","x-finan-epoch","x-finan-audience","x-finan-confirm"]);
   const headers=String(req.headers["access-control-request-headers"]||"").toLowerCase().split(",").map(s=>s.trim()).filter(Boolean);
   if(!["GET","POST"].includes(req.headers["access-control-request-method"])||headers.some(h=>!allowed.has(h)))return {status:403,error:"Preflight não autorizado."};
   res.setHeader("Access-Control-Allow-Methods","GET, POST");res.setHeader("Access-Control-Allow-Headers",[...allowed].join(", "));res.setHeader("Access-Control-Max-Age","600");return {status:204};
  }
  if(!transport(ctx))return {status:403,error:"Acesso remoto desativado ou sem HTTPS."};
  return null;
 }
 function metadata(req,challenge){
  if(!/^[a-f0-9]{32,64}$/.test(challenge||""))throw Error("Desafio inválido.");
  const ctx=context(req),meta={protocol:1,serverId:data.serverId,publicKey:data.publicKey,epoch,audience:ctx.audience,serverTime:clock(),remoteEnabled:ctx.enabled};
  meta.proof=c.sign("sha256",Buffer.from(identityMessage(meta,challenge)),{key:privateKey,dsaEncoding:"ieee-p1363"}).toString("base64url");return meta;
 }
 function pair(req,b){
  sync();
  const ctx=context(req);if(!rate("pair:"+ctx.ip,10,15*60000)||!rate("pair:global",100,15*60000))return {status:429,error:"Limite de autorizações atingido. Aguarde 15 minutos."};
  const masterSnapshot=masterValue(),authorizationGeneration=authState.generation(),isMaster=equal(String(req.headers.authorization||""),"Bearer "+masterSnapshot);
  if(!isMaster&&(!authenticate||!b.username&&!b.invite))return {status:401,error:"Chave de autorização ou identidade inválida."};
  const gate=policy();if(ctx.remote&&gate.validating&&!equal(b.validationToken||"",gate.validationToken||"missing"))return {status:403,error:"O túnel ainda está em validação."};
  const j=b.publicKey;
  if(!j||j.kty!=="EC"||j.crv!=="P-256"||j.d||!/^[A-Za-z0-9_-]{43}$/.test(j.x||"")||!/^[A-Za-z0-9_-]{43}$/.test(j.y||""))throw Error("Chave pública de dispositivo inválida.");
  c.createPublicKey({key:{kty:j.kty,crv:j.crv,x:j.x,y:j.y},format:"jwk"});
  if(typeof b.name!=="string"||!b.name.trim()||b.name.length>80)throw Error("Informe um nome de dispositivo de até 80 caracteres.");
  data.devices=data.devices.filter(d=>validDevice(d)&&d.expires>clock()&&d.lastSeen+d.idle>clock());if(data.devices.length>=30)throw Error("Revogue um dos dispositivos antes de autorizar outro.");
  const candidate=isMaster?"owner":identifyUser(b),userGeneration=candidate?authState.userGeneration(candidate):"initial";
  let userId="owner";if(!isMaster){try{userId=authenticate(b).id;}catch{return {status:401,error:"Identidade, senha ou convite inválidos."};}}
  const session=c.randomBytes(32).toString("hex"),now=clock(),remember=b.remember===true;
  const device={id:c.randomUUID(),userId,authGeneration:authorizationGeneration,masterGeneration:hash(masterSnapshot),userGeneration,sessionHash:hash(session),name:b.name.trim(),publicKey:{kty:j.kty,crv:j.crv,x:j.x,y:j.y},origin:ctx.origin,created:now,lastSeen:now,expires:now+(remember?REMEMBER_MAX:8*3600000),idle:remember?REMEMBER_IDLE:2*3600000,remember};
  data.devices.push(device);writePrivate(file,data);if(ctx.remote&&gate.validating)writePrivate(remoteFile,{...gate,validationDeviceId:device.id});return {status:201,session,id:device.id,userId,expires:device.expires,serverId:data.serverId,serverTime:now};
 }
 function precheck(req){
  sync();
  const ctx=context(req),auth=String(req.headers.authorization||"");
  if(!ctx.remote&&equal(auth,"Bearer "+masterValue()))return null;
  const token=auth.match(/^FinanSession ([a-f0-9]{64})$/)?.[1],device=token?data.devices.find(d=>equal(d.sessionHash,hash(token))):null;
  if(!validDevice(device)||!isUserActive(device.userId||"owner")||device.expires<=clock()||device.lastSeen+device.idle<=clock())return {status:rate("early:"+ctx.ip,30)?401:429,code:"SESSION_INVALID",error:"Autorize este dispositivo novamente."};
  if(ctx.remote&&policy().validating&&device.id!==policy().validationDeviceId)return {status:403,error:"Túnel em validação: acesso financeiro bloqueado."};
  if(device.origin!==ctx.origin||req.headers["x-finan-audience"]!==ctx.audience)return {status:403,error:"Origem ou destino não autorizado."};
  if(req.headers["x-finan-epoch"]!==epoch)return {status:401,code:"EPOCH_CHANGED",error:"Reconecte ao servidor reiniciado."};return null;
 }
 function authorize(req,bytes=Buffer.alloc(0)){
  sync();
  const ctx=context(req),auth=String(req.headers.authorization||"");
  if(!ctx.remote&&equal(auth,"Bearer "+masterValue()))return {master:true,id:null,userId:"owner"};
  if(!rate("invalid:"+ctx.ip,120))return {status:429,error:"Muitas tentativas de autenticação."};
  const token=auth.match(/^FinanSession ([a-f0-9]{64})$/)?.[1];
  const device=token?data.devices.find(d=>equal(d.sessionHash,hash(token))):null;
  if(!validDevice(device)||!isUserActive(device.userId||"owner")||device.expires<=clock()||device.lastSeen+device.idle<=clock())return {status:401,code:"SESSION_INVALID",error:"Autorize este dispositivo novamente."};
  if(ctx.remote&&policy().validating&&device.id!==policy().validationDeviceId)return {status:403,error:"Túnel em validação: acesso financeiro bloqueado."};
  if(device.origin!==ctx.origin||req.headers["x-finan-audience"]!==ctx.audience)return {status:403,error:"Origem ou destino da sessão não autorizado."};
  if(req.headers["x-finan-epoch"]!==epoch)return {status:401,code:"EPOCH_CHANGED",error:"Reconecte ao servidor reiniciado."};
  const time=String(req.headers["x-finan-time"]||""),nonce=String(req.headers["x-finan-nonce"]||""),proof=String(req.headers["x-finan-proof"]||"");
  if(!/^\d{13}$/.test(time)||Math.abs(clock()-Number(time))>90000||!/^[a-f0-9]{32}$/.test(nonce)||!/^[A-Za-z0-9_-]{86}$/.test(proof))return {status:401,error:"Prova de sessão inválida ou expirada."};
  for(const [k,expiry] of nonces)if(expiry<=clock())nonces.delete(k);
  const replay=device.id+":"+nonce;if(nonces.has(replay))return {status:401,error:"Solicitação já utilizada."};
  const key=c.createPublicKey({key:device.publicKey,format:"jwk"});
  if(!c.verify("sha256",Buffer.from(canonical(req.method,req.url,ctx.audience,epoch,time,nonce,bytes)),{key,dsaEncoding:"ieee-p1363"},Buffer.from(proof,"base64url")))return {status:401,error:"Prova de sessão inválida."};
  const failedBucket=buckets.get("invalid:"+ctx.ip);if(failedBucket)failedBucket.count=Math.max(0,failedBucket.count-1);
  if(!rate("device:"+device.id,600))return {status:429,error:"Limite de uso do dispositivo atingido."};
  nonces.set(replay,clock()+180000);
  if(clock()-device.lastSeen>=60000){device.lastSeen=clock();if(device.remember){device.expires=Math.max(device.expires,clock()+REMEMBER_MAX);device.idle=Math.max(device.idle,REMEMBER_IDLE);}writePrivate(file,data);}return {id:device.id,userId:device.userId||"owner"};
 }
 function devices(current,userId="owner"){sync();return data.devices.filter(d=>(d.userId||"owner")===userId).map(d=>{const {id,name,origin,created,lastSeen,expires,idle,remember}=d;return {id,name,origin,created,lastSeen,expires:Math.min(expires,lastSeen+idle),absoluteExpires:expires,remember,revoked:!validDevice(d),expired:Math.min(expires,lastSeen+idle)<=clock(),current:id===current};});}
 function revoke(id,userId="owner"){sync();const d=data.devices.find(d=>d.id===id&&(d.userId||"owner")===userId);if(!d)throw Error("Dispositivo ausente.");authState.revoke(d.id);d.revoked=true;writePrivate(file,data);}
 function revokeUser(userId,except){sync();const generation=authState.rotateUser(userId);for(const d of data.devices)if((d.userId||"owner")===userId){if(d.id===except)d.userGeneration=generation;else d.revoked=true;}writePrivate(file,data);}
 return {revokeUser,cors,metadata,pair,precheck,authorize,devices,revoke,context,policy,serverId:data.serverId};
}
module.exports={createSessions,canonical,identityMessage,remoteURL,readPrivate,writePrivate,SITE,PAGE};
