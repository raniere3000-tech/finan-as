const {chromium}=require("playwright");
const {spawn}=require("node:child_process");
const fs=require("node:fs");
const os=require("node:os");
const path=require("node:path");
const assert=require("node:assert/strict");
(async()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),"finan-ui-test-"));
 const child=spawn(process.execPath,["server/http.cjs"],{cwd:path.join(__dirname,".."),env:{...process.env,FINAN_HOME:home,FINAN_PORT:"18796"},stdio:["ignore","pipe","pipe"]});
 let browser;
 try{
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error("Servidor não iniciou")),5000);
    child.stdout.once("data",()=>{clearTimeout(timer);resolve();});
    child.once("error",reject);
  });
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("https://**/*",r=>r.abort());
  await page.goto("http://127.0.0.1:18796/");
  await page.click("#cvSkip");
  await page.waitForTimeout(550);
  await page.click('#primaryNav [data-route="inteligencia"]');
  await page.fill("#finanKey",fs.readFileSync(path.join(home,"access.key"),"utf8").trim());
  await page.click("#finanConnect button");
  await page.waitForFunction(()=>document.getElementById("serverConnection").textContent==="Servidor conectado");
  assert.equal(await page.isDisabled("#googleConnect"),true);
  await page.fill('#simulationFields [data-name="principal"]',"100,00");
  await page.fill('#simulationFields [data-name="contribution"]',"10,00");
  await page.fill('#simulationFields [data-name="months"]',"2");
  await page.fill('#simulationFields [data-name="monthlyRate"]',"1");
  await page.fill('#simulationFields [data-name="monthlyInflation"]',"0");
  await page.click('#simulationForm button[type="submit"]');
  await page.waitForFunction(()=>document.getElementById("simulationResult").textContent.includes("122,11"));
  assert.equal(await page.evaluate(()=>state.manuais.length),0);
  for(const kind of ["debt","purchase","budget"]){
    await page.selectOption("#simulationKind",kind);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Simulador "+kind+" respeita a largura do celular");
  }

  await page.click('[data-intel="learning"]');
  await page.click("#learningMode");
  await page.selectOption("#learningMode","diário");
  await page.waitForTimeout(200);
  await page.click("#finanAssistant");
  await page.fill("#assistantQuestion","Qual é meu saldo?");
  await page.check("#assistantRemember");
  await page.click("#assistantForm button");
  await page.waitForFunction(()=>document.getElementById("assistantHistory").textContent.includes("Banco privado"));
  await page.click("#assistantClose");
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert(await page.evaluate(async()=>{
    const cachesList=await caches.keys();
    for(const name of cachesList)for(const request of await (await caches.open(name)).keys())if(new URL(request.url).pathname.startsWith("/api/"))return false;
    return true;
  }));
  await page.context().setOffline(true);
  await page.reload();
  await page.click("#cvSkip");
  await page.waitForTimeout(550);
  await page.click('#primaryNav [data-route="lancamentos"]');
  await page.fill("#freeEntryText","Lanche R$ 15,00");
  await page.click("#freeEntryForm button");
  await page.click("#freeEntryPreview button");
  assert.equal(await page.evaluate(()=>state.manuais[0].val),15);
  assert.deepEqual(errors,[]);
  console.log("OK interface autenticada, simulador, aprendizagem, assistente, PWA offline e exclusão de APIs do cache");
 }finally{
  await browser?.close();
  const exited=new Promise(resolve=>child.once("exit",resolve));
  child.kill("SIGTERM");await exited;
  fs.rmSync(home,{recursive:true,force:true});
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
