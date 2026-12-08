(function(){
 const DB="finan-as-devices-v1",URL_KEY="finan-remote-url",enc=new TextEncoder();
 const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("");
 const random=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
 const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
 const unb64=text=>Uint8Array.from(atob(text.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
 const digest=async bytes=>hex(await crypto.subtle.digest("SHA-256",bytes));
 let credential=null,meta=null,offset=0,retry=null,delay=1000,connecting=null,base="",generation=0;
 const emit=(state,message)=>window.dispatchEvent(new CustomEvent("finan:connection",{detail:{state,message,hasSession:!!credential,url:base}}));
 function normalize(value){
  const u=new URL(value);if(u.username||u.password||u.search||u.hash||u.pathname!=="/")throw Error("Informe somente o endereço do servidor, sem caminhos, parâmetros ou credenciais.");
  const local=u.protocol==="http:"&&u.hostname==="127.0.0.1";
  if(!local&&!(u.protocol==="https:"&&u.hostname.includes(".")&&!u.port&&!/^(localhost|127\.|0\.|\[|.*\.local$)/.test(u.hostname)))throw Error("Use o endereço HTTPS do túnel ou o endereço local 127.0.0.1.");
  if(location.protocol==="https:"&&local)throw Error("No GitHub Pages, informe o túnel HTTPS.");return u.origin;
 }
 async function db(action,value){
  return new Promise((resolve,reject)=>{
   const open=indexedDB.open(DB,1);open.onupgradeneeded=()=>open.result.createObjectStore("device");open.onerror=()=>reject(Error("Não foi possível acessar o armazenamento do dispositivo."));
   open.onsuccess=()=>{const database=open.result,tx=database.transaction("device",action==="get"?"readonly":"readwrite"),s=tx.objectStore("device");let result;
    const req=action==="get"?s.get("current"):action==="delete"?s.delete("current"):s.put(value,"current");req.onsuccess=()=>{result=req.result;};tx.oncomplete=()=>{database.close();resolve(result);};tx.onerror=()=>{database.close();reject(Error("Não foi possível guardar o dispositivo."));};
   };
  });
 }
 function schedule(){clearTimeout(retry);if(!credential)return;retry=setTimeout(()=>reconnect().catch(()=>{}),delay);delay=Math.min(60000,delay*2);}
 async function fetchSafe(url,options={}){
  return fetch(url,{...options,credentials:"omit",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(20000)});
 }
 async function handshake(expected){
  if(!base)throw Error("Informe o endereço HTTPS do túnel.");
  const address=base,version=generation;
  const challenge=random(),r=await fetchSafe(address+"/api/connection?challenge="+challenge),data=await r.json();if(!r.ok)throw Error(data.error||"Servidor indisponível.");
  if(data.protocol!==1||data.audience!==base||typeof data.epoch!=="string"||!Number.isSafeInteger(data.serverTime))throw Error("O servidor não confirmou este endereço.");
  const j=data.publicKey;if(!j||j.kty!=="EC"||j.crv!=="P-256"||j.d)throw Error("Identidade do servidor inválida.");
  const fingerprint=await digest(enc.encode(JSON.stringify({kty:j.kty,crv:j.crv,x:j.x,y:j.y})));
  if(expected&&(fingerprint!==expected.fingerprint||data.serverId!==expected.serverId))throw Error("Servidor diferente do dispositivo autorizado. Confira o endereço e autorize novamente com sua chave.");
  const key=await crypto.subtle.importKey("jwk",j,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
  const message=["finan-server-v1",challenge,data.serverId,data.audience,data.epoch,data.serverTime].join("\n");
  if(!await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,unb64(data.proof),enc.encode(message)))throw Error("O servidor não comprovou sua identidade.");
  if(version!==generation||address!==base)throw Error("O endereço foi alterado durante a conexão.");
  meta=data;offset=data.serverTime-Date.now();return {...data,fingerprint};
 }
 async function request(target,options={},repeated=false){
  if(!credential)throw Error("Conecte e autorize este dispositivo.");
  const endpoint=new URL(target,base);if(endpoint.origin!==base||!endpoint.pathname.startsWith("/api/")||endpoint.hash||/[\r\n\\]/.test(target))throw Error("Operação inválida.");target=endpoint.pathname+endpoint.search;
  if(!meta)await handshake(credential);
  const address=base,version=generation;
  const method=options.method||"GET",body=options.body===undefined?undefined:options.body instanceof Blob?await options.body.arrayBuffer():typeof options.body==="string"?enc.encode(options.body):options.body;
  const time=String(Date.now()+offset),nonce=random(),bodyHash=await digest(body||new Uint8Array());
  const message=["finan-request-v1",method,target,address,meta.epoch,time,nonce,bodyHash].join("\n");
  const proof=b64(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},credential.privateKey,enc.encode(message)));
  let r;
  if(version!==generation)throw Error("O endereço mudou; repita a ação.");
  try{r=await fetchSafe(address+target,{...options,method,body,headers:{...(options.headers||{}),Authorization:"FinanSession "+credential.session,"X-Finan-Time":time,"X-Finan-Nonce":nonce,"X-Finan-Epoch":meta.epoch,"X-Finan-Audience":address,"X-Finan-Proof":proof}});}
  catch{emit("offline","Sem conexão com o servidor. O modo local permanece disponível.");schedule();throw Error("Sem conexão com o servidor. Confira o túnel e a internet.");}
  if(r.status===401){const error=await r.json();if(error.code==="EPOCH_CHANGED"&&!repeated){await handshake(credential);if(method==="GET")return request(target,options,true);throw Error("Servidor reconectado. Repita a ação para confirmá-la.");}
   await window.finanOffline?.beforeLogout();credential=null;meta=null;await db("delete").catch(()=>{});emit("expired",error.error||"Autorize o dispositivo novamente.");window.finanOffline?.lock();throw Error(error.error||"Sessão expirada ou revogada.");}
  if(r.status===429){emit("limited","Limite de uso atingido. Aguarde antes de tentar novamente.");throw Error("Limite de uso atingido. Aguarde.");}
  return r;
 }
 async function reconnect(){
  if(connecting)return connecting;if(!credential)return false;
  const current=generation;
  connecting=(async()=>{try{emit("connecting","Reconectando ao servidor…");await handshake(credential);if(current!==generation)return false;const response=await request("/api/security/check");if(!response.ok)throw Error("Não foi possível validar a sessão.");clearTimeout(retry);delay=1000;emit("connected","Servidor conectado");return true;}
   catch(e){emit("offline",e.message);schedule();throw e;}finally{connecting=null;}})();return connecting;
 }
 async function setURL(value){const next=normalize(value);generation++;clearTimeout(retry);base=next;meta=null;localStorage.setItem(URL_KEY,next);emit("configured","Endereço salvo. Conecte ou reconecte o dispositivo.");if(credential)return reconnect();}
 async function connect({url,key,name,remember,username,password,invite,profileName}){
  if(credential&&(username||invite||window.finanOffline?.privateMode))throw Error("Saia do perfil atual e reabra o aplicativo antes de entrar com outra identidade.");
  if(!crypto?.subtle)throw Error("Use uma página HTTPS ou o endereço local seguro.");
  await ready;await setURLWithoutReconnect(url);
  const identity=await handshake(credential),keys=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]),publicKey=await crypto.subtle.exportKey("jwk",keys.publicKey);
  const version=generation;let r;try{r=await fetchSafe(base+"/api/session",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({publicKey,name,remember:!!remember,username,password,invite,profileName})});}finally{key="";password="";invite="";}
  const result=await r.json();if(!r.ok)throw Error(result.error||"Não foi possível autorizar.");
  if(version!==generation)throw Error("O endereço mudou durante a autorização. Reconecte.");
  if(result.serverId!==identity.serverId)throw Error("O servidor mudou durante a autorização.");
  credential={session:result.session,id:result.id,userId:result.userId||"owner",remember:!!remember,expires:result.expires,privateKey:keys.privateKey,fingerprint:identity.fingerprint,serverId:result.serverId};
  if(window.finanOffline&&(window.finanOffline.privateMode||username||profileName)){try{await window.finanOffline.enable({newSession:true});}catch(error){await logout().catch(()=>{});throw error;}}
  if(remember){try{await db("put",credential);}catch(e){await logout();throw e;}}else await db("delete").catch(()=>{});
  delay=1000;emit("connected","Servidor conectado");return result;
 }
 async function setURLWithoutReconnect(url){generation++;clearTimeout(retry);base=normalize(url);meta=null;localStorage.setItem(URL_KEY,base);}
 async function logout(){
  await window.finanOffline?.beforeLogout();
  let error;try{if(credential){const r=await request("/api/devices/revoke",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:credential.id,confirm:true})});if(!r.ok)throw Error("O servidor não confirmou a revogação.");}}
  catch(e){error=e;}finally{credential=null;meta=null;generation++;clearTimeout(retry);await db("delete").catch(()=>{});emit("disconnected",error?"Dispositivo esquecido neste navegador. Revogue-o no servidor quando a conexão voltar.":"Dispositivo revogado e desconectado.");window.finanOffline?.lock();}if(error)throw error;
 }
 const ready=(async()=>{
  try{base=window.FINAN_SERVER?location.origin:localStorage.getItem(URL_KEY)||"";if(base)base=normalize(base);credential=await db("get")||null;if(credential&&!credential.remember&&credential.expires<=Date.now()){credential=null;await db("delete");}return !!credential;}catch{return false;}
 })();
 async function ensureCacheKey(){
  if(!credential)throw Error("Entre no perfil para acessar o cache.");if(credential.cacheKey)return;
  const r=await request("/api/offline/key"),result=await r.json();if(!r.ok||!/^[a-f0-9]{64}$/.test(result.key||""))throw Error("Chave de cache privado indisponível.");
  const bytes=Uint8Array.from(result.key.match(/../g),v=>parseInt(v,16));credential.cacheKey=await crypto.subtle.importKey("raw",bytes,{name:"AES-GCM"},false,["encrypt","decrypt"]);bytes.fill(0);result.key="";
  if(credential.remember!==false)await db("put",credential);
 }
 window.finanConnection={ensureCacheKey,get principal(){return credential?{userId:credential.userId||"owner",serverId:credential.serverId,cacheKey:credential.cacheKey}:null;},ready,connect,setURL,reconnect,request,logout,get url(){return base;},get hasSession(){return !!credential;},get deviceId(){return credential?.id;}};
 window.addEventListener("online",()=>{if(credential)reconnect().catch(()=>{});});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&credential)reconnect().catch(()=>{});});
})();
