const {chromium}=require("playwright"),{spawn}=require("node:child_process"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),assert=require("node:assert/strict");
(async()=>{
 const root=path.join(__dirname,".."),home=fs.mkdtempSync(path.join(os.tmpdir(),"finan-remote-ui-")),port=18805,site="https://raniere3000-tech.github.io/finan-as/",first="https://ficticio.trycloudflare.com",second="https://outro-ficticio.trycloudflare.com";
 const policy=url=>fs.writeFileSync(path.join(home,"remote.json"),JSON.stringify({enabled:true,publicOrigin:url}),{mode:0o600});policy(first);
 const server=spawn(process.execPath,["server/http.cjs"],{cwd:root,env:{...process.env,FINAN_HOME:home,FINAN_PORT:String(port)},stdio:["ignore","pipe","pipe"]});let browser;
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Servidor não iniciou")),5000);server.stdout.once("data",()=>{clearTimeout(timer);resolve();});server.once("error",reject);});
  const master=fs.readFileSync(path.join(home,"access.key"),"utf8").trim();
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH});const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage();page.on("dialog",d=>d.accept());const errors=[];page.on("pageerror",e=>errors.push(e.message));let available=true,masterUses=0,privateWrong=0;
  await page.route("https://**/*",async route=>{
   const request=route.request(),url=new URL(request.url());
   if(url.hostname.endsWith("trycloudflare.com")){
    if(!available)return route.abort();
    if((request.headers().authorization||"").startsWith("Bearer "))masterUses++;
    if(url.hostname==="evil.trycloudflare.com"&&!url.pathname.startsWith("/api/connection"))privateWrong++;
    const response=await page.request.fetch("http://127.0.0.1:"+port+url.pathname+url.search,{method:request.method(),headers:{...request.headers(),host:"127.0.0.1:"+port,origin:"https://raniere3000-tech.github.io","x-forwarded-proto":"https","cf-connecting-ip":"192.0.2.4"},data:request.postDataBuffer()||undefined});return route.fulfill({response});
   }
   if(url.origin==="https://raniere3000-tech.github.io"&&url.pathname.startsWith("/finan-as/")){
    const file=url.pathname.slice("/finan-as/".length)||"index.html";if(["index.html","sw.js","app/manifest.webmanifest","app/icon.svg","app/icon-192.png","app/icon-512.png"].includes(file))return route.fulfill({path:path.join(root,file),contentType:file.endsWith("html")?"text/html":file.endsWith("js")?"application/javascript":file.endsWith("json")||file.endsWith("webmanifest")?"application/manifest+json":file.endsWith("png")?"image/png":"image/svg+xml"});
   }
   return route.abort();
  });
  await page.goto(site);await page.click("#cvSkip");await page.waitForTimeout(550);await page.click('#primaryNav [data-route="inteligencia"]');
  await page.fill("#finanServerURL",first);await page.fill("#finanDeviceName","Android fictício");await page.fill("#finanKey",master);await page.check("#finanRemember");await page.click("#finanConnect button:not([type])");
  await page.waitForFunction(()=>document.getElementById("serverConnection").textContent==="Servidor conectado");await page.waitForFunction(()=>!document.getElementById("finanTools").hidden);
  assert.equal(await page.inputValue("#finanKey"),"");assert.equal(masterUses,1);
  assert.equal(await page.evaluate(m=>JSON.stringify(localStorage).includes(m),master),false);
  const keyState=await page.evaluate(()=>new Promise((resolve,reject)=>{const req=indexedDB.open("finan-as-devices-v1",1);req.onsuccess=()=>{const db=req.result,r=db.transaction("device").objectStore("device").get("current");r.onsuccess=async()=>{const d=r.result;let exported=false;try{await crypto.subtle.exportKey("jwk",d.privateKey);exported=true;}catch{}db.close();resolve({extractable:d.privateKey.extractable,exported});};r.onerror=reject;};}));assert.deepEqual(keyState,{extractable:false,exported:false});
  await page.reload();await page.waitForFunction(()=>document.getElementById("serverConnection").textContent==="Servidor conectado");assert.equal(masterUses,1);
  await page.click("#cvSkip");await page.waitForTimeout(550);await page.click('#primaryNav [data-route="inteligencia"]');
  available=false;await page.evaluate(()=>window.finanAPI("status").catch(()=>{}));available=true;await page.waitForFunction(()=>document.getElementById("serverConnection").textContent==="Servidor conectado",null,{timeout:15000});assert.equal(masterUses,1);
  policy(second);await page.fill("#finanServerURL",second);await page.click("#finanSaveURL");await page.waitForFunction(()=>document.getElementById("serverConnection").textContent==="Servidor conectado");assert.equal(await page.evaluate(()=>localStorage.getItem("finan-remote-url")),second);assert.equal(masterUses,1);
  await page.fill("#finanServerURL","https://evil.trycloudflare.com");await page.click("#finanSaveURL");await page.waitForFunction(()=>document.getElementById("finanStatus").textContent.includes("não confirmou"));assert.equal(privateWrong,0);
  await page.fill("#finanServerURL",second);await page.click("#finanSaveURL");await page.waitForFunction(()=>document.getElementById("serverConnection").textContent==="Servidor conectado");
  await page.click('[data-intel="overview"]');await page.click("#devicesRefresh");await Promise.all([page.waitForEvent("load"),page.getByRole("button",{name:"Revogar dispositivo",exact:true}).click()]);
  await page.waitForFunction(()=>window.finanConnection&&!window.finanConnection.hasSession);assert.equal(masterUses,1);
  await page.reload();await page.evaluate(()=>window.finanConnection.ready);assert.equal(await page.evaluate(()=>window.finanConnection.hasSession),false);
  assert.equal(privateWrong,0);assert.deepEqual(errors,[]);console.log("OK GitHub Pages: sessão não exportável, nenhuma chave original guardada, recarga, reconexão, troca de túnel com identidade e revogação");
 }finally{await browser?.close();const exit=new Promise(r=>server.once("exit",r));server.kill("SIGTERM");await exit;fs.rmSync(home,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
