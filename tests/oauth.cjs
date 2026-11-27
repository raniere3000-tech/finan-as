const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
const {createOAuth,publicStatus,scope}=require("../server/oauth.cjs");
const folder=fs.mkdtempSync(path.join(os.tmpdir(),"finan-oauth-test-"));
const file=path.join(folder,"credentials.json");
fs.writeFileSync(file,JSON.stringify({installed:{client_id:"synthetic.apps.googleusercontent.com",client_secret:"synthetic",redirect_uris:["http://localhost"]}}),{mode:0o600});
function fixture(request){
 const v={drive:{enabled:false}};
 const store={read:()=>structuredClone(v),update:fn=>fn(v)};
 return {store,v,oauth:createOAuth(store,"http://127.0.0.1:8793",{file,request})};
}
test("OAuth usa escopo mínimo, PKCE, vínculo ao navegador e código de uso único",async()=>{
 let called;
 const {v,oauth}=fixture(async(url,options)=>{called={url,body:options.body};return {ok:true,json:async()=>({access_token:"synthetic-access",refresh_token:"synthetic-refresh",expires_in:3600,scope})};});
 const start=oauth.start(),url=new URL(start.url);
 assert.equal(url.searchParams.get("scope"),scope);
 assert.equal(url.searchParams.get("code_challenge_method"),"S256");
 const query=new URLSearchParams({state:url.searchParams.get("state"),code:"synthetic-code"});
 await assert.rejects(oauth.callback(query,"wrong-browser"),/inválida/);
 await oauth.callback(query,start.cookie);
 assert.equal(called.url,"https://oauth2.googleapis.com/token");
 assert.equal(called.body.get("code"),"synthetic-code");
 assert(called.body.get("code_verifier").length>=43);
 assert.equal(v.drive.oauth.refreshToken,"synthetic-refresh");
 const visible=JSON.stringify(publicStatus(v));
 assert(!visible.includes("synthetic-access"));assert(!visible.includes("synthetic-refresh"));
 await assert.rejects(oauth.callback(query,start.cookie),/inválida/);
});
test("Renovação concorrente faz uma requisição e revogação apaga tokens locais",async()=>{
 let refreshes=0;
 const {v,oauth}=fixture(async(url)=>{
   if(url.endsWith("/revoke"))return {ok:true};
   refreshes++;
   await new Promise(resolve=>setTimeout(resolve,10));
   return {ok:true,json:async()=>({access_token:"new-access",expires_in:3600,scope})};
 });
 v.drive.oauth={accessToken:"old",refreshToken:"refresh",expires:0};
 const values=await Promise.all([oauth.accessToken(),oauth.accessToken()]);
 assert.deepEqual(values,["new-access","new-access"]);assert.equal(refreshes,1);
 assert.equal((await oauth.disconnect()).revoked,true);
 assert.equal(v.drive.oauth,undefined);assert.equal(v.drive.enabled,false);
});
test("Desconexão durante troca impede reaparecimento dos tokens",async()=>{
 let finish;
 const {v,oauth}=fixture(()=>new Promise(resolve=>{finish=resolve;}));
 v.drive.oauth={accessToken:"old",refreshToken:"refresh",expires:0};
 const promise=oauth.accessToken();
 await oauth.disconnect(false);
 finish({ok:true,json:async()=>({access_token:"new-access",expires_in:3600,scope})});
 await assert.rejects(promise,/cancelada/);
 assert.equal(v.drive.oauth,undefined);
});
test("Permissão revogada exige reconexão e preserva ausência de tokens",async()=>{
 const {v,oauth}=fixture(async()=>({ok:false,status:400}));
 v.drive.oauth={accessToken:"old",refreshToken:"refresh",expires:0};
 await assert.rejects(oauth.accessToken());
 assert.equal(v.drive.oauth,undefined);assert.equal(v.drive.enabled,false);
});
test.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
test("OAuth recusa escopo mais amplo que o solicitado",async()=>{
 const {v,oauth}=fixture(async()=>({ok:true,json:async()=>({access_token:"access",refresh_token:"refresh",expires_in:3600,scope:scope+" https://www.googleapis.com/auth/drive.readonly"})}));
 const start=oauth.start(),state=new URL(start.url).searchParams.get("state");
 await assert.rejects(oauth.callback(new URLSearchParams({state,code:"synthetic-code"}),start.cookie),/escopo diferente/);
 assert.equal(v.drive.oauth,undefined);
});
