const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const drive=require("../server/drive.cjs");
const {initial}=require("../server/engine.cjs");
function fixture(){
 let value=initial();value.drive.enabled=true;value.drive.oauth={accessToken:"synthetic"};value.drive.folder="synthetic_folder_123";
 return {read:()=>structuredClone(value),update(fn){const next=structuredClone(value),result=fn(next);value=next;return result;}};
}
test("Drive percorre páginas e não reimporta um arquivo repetido",async()=>{
 const store=fixture();
 const original=global.fetch;
 const bytes=fs.readFileSync(path.join(__dirname,"fixtures","Nubank_2026-10-18.csv"));
 let downloads=0,pages=0;
 drive.configure({accessToken:async()=>"synthetic"});
 global.fetch=async url=>{
   const parsed=new URL(url);
   assert.equal(parsed.hostname,"www.googleapis.com");
   if(parsed.searchParams.get("alt")==="media"){downloads++;return new Response(bytes);}
   if(parsed.pathname.endsWith("/synthetic_folder_123"))return Response.json({mimeType:"application/vnd.google-apps.folder",trashed:false});
   pages++;
   return parsed.searchParams.has("pageToken")?Response.json({files:[]}):Response.json({nextPageToken:"next",files:[{id:"synthetic_file_123",name:"Nubank_2026-10-18.csv",version:"1",size:bytes.length}]});
 };
 try{
   const first=await drive.sync(store,new AbortController().signal);
   assert.equal(first.processado,1);assert.equal(store.read().state.arquivos.length,1);
   const again=await drive.sync(store,new AbortController().signal);
   assert.equal(again.processado,0);assert.equal(downloads,1);assert.equal(pages,4);
 }finally{global.fetch=original;drive.configure(null);}
});
test("Drive registra revogação e aplica espera após limite do fornecedor",async()=>{
 const store=fixture(),original=global.fetch;
 drive.configure({accessToken:async()=>"synthetic"});
 try{
   global.fetch=async()=>new Response("",{status:403});
   await assert.rejects(drive.sync(store,new AbortController().signal),/revogado/);
   assert(store.read().drive.nextRetry>Date.now());
   global.fetch=async()=>new Response("",{status:429,headers:{"Retry-After":"120"}});
   const before=Date.now();
   await assert.rejects(drive.sync(store,new AbortController().signal),/429/);
   assert(store.read().drive.nextRetry>=before+120000);
   assert.equal(store.read().state.arquivos.length,0);
 }finally{global.fetch=original;drive.configure(null);}
});
