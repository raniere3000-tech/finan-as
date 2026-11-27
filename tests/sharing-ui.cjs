const {chromium}=require("playwright"),{spawn}=require("node:child_process"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict");
(async()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),"finan-sharing-ui-")),root=path.join(__dirname,".."),port=18809;
 const server=spawn(process.execPath,["server/http.cjs"],{cwd:root,env:{...process.env,FINAN_HOME:home,FINAN_PORT:String(port)},stdio:["ignore","pipe","pipe"]});let browser;
 try{
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("Servidor não iniciou")),5000);server.stdout.once("data",()=>{clearTimeout(timer);resolve();});server.once("error",reject);});
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH});const context=await browser.newContext({viewport:{width:390,height:844},permissions:["clipboard-read","clipboard-write"]}),page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept(d.type()==="prompt"?"Conferência fictícia":undefined));
  await page.route("https://**/*",r=>r.abort());await page.goto("http://127.0.0.1:"+port+"/");await page.click("#cvSkip");await page.waitForTimeout(550);
  await page.click('#primaryNav [data-route="cartoes"]');await page.locator("#financeNav button").filter({hasText:"Compartilhamentos"}).click();
  await page.locator("#shPersonDetails summary").click();await page.fill("#shPersonName","Ana Silva");await page.fill("#shAliases","ANA PIX");await page.click("#shPersonForm button:not([type])");
  await page.waitForFunction(()=>state.sharing.participants.length===2);
  await page.locator("#shExpenseDetails summary").click();await page.fill("#shTitle","Netflix");await page.selectOption("#shCompany","netflix");await page.fill("#shAmount","90,00");await page.fill("#shStart","2026-11-01");await page.selectOption("#shCategory","LAZER");await page.click("#shExpenseForm button:not([type])");
  await page.waitForFunction(()=>state.sharing.expenses.length===1);assert.equal(await page.locator("#shMetrics").textContent().then(t=>t.includes("90,00")),true);
  const frozen=await page.evaluate(()=>JSON.stringify(state.sharing.cycles.find(c=>c.month===24322)));
  await page.getByRole("button",{name:"Registrar pagamento",exact:true}).click();await page.fill('#shReceiptLines [data-receipt="amount"]',"20,00");await page.fill("#shReceiptDate","2026-11-10");await page.fill("#shReceiptRef","RECIBO-001");await page.click("#shReceiptForm button:not([type])");
  await page.waitForFunction(()=>state.sharing.receipts.length===1);assert((await page.locator("#shView").textContent()).includes("parcial"));
  await page.evaluate(()=>{state.manuais.push({id:"pix-restante",date:"2026-11-10",desc:"PIX ANA SILVA NETFLIX",val:25,tipo:"Entrada",cat:"OUTROS"});state.lastStatementImport="2026-11-11T12:00:00Z";save();build();window.renderSharing();});
  await page.click("#shReconcile");await page.getByRole("button",{name:"Conferir distribuição",exact:true}).click();await page.click("#shReceiptForm button:not([type])");await page.waitForFunction(()=>state.sharing.receipts.length===2);
  assert.equal(await page.evaluate(()=>ITEMS.filter(i=>!i.ign&&i.tipo==="Entrada").reduce((s,i)=>s+i.val,0)),0);
  await page.click('[data-sh-tab="people"]');await page.locator("#shView .sh-card").filter({hasText:"Ana Silva"}).getByRole("button",{name:"Página desta pessoa"}).click();await page.waitForFunction(()=>document.getElementById("shView").textContent.includes("Página de Ana Silva"));
  await page.click("#shCopyReminder");await page.waitForFunction(()=>document.getElementById("shMessage").textContent.includes("Lembrete copiado"));assert((await page.evaluate(()=>navigator.clipboard.readText())).includes("Ana Silva"));
  const download=page.waitForEvent("download");await page.click('[data-sh-export="html"]');assert((await download).suggestedFilename().includes("compartilhamentos"));
  await page.selectOption("#shPeriod","month");await page.click('[data-sh-tab="receipts"]');await page.waitForFunction(()=>document.querySelectorAll("#shView .sh-card").length===2);await page.getByRole("button",{name:"Reverter",exact:true}).first().click();await page.waitForFunction(()=>state.sharing.receipts.some(r=>r.reversed));
  await page.selectOption("#shPersonFilter","");await page.click('[data-sh-tab="subscription"]');await page.getByRole("button",{name:"Agendar alteração"}).click();await page.fill("#shAmount","120,00");await page.click("#shExpenseForm button:not([type])");await page.waitForFunction(()=>state.sharing.expenses[0].versions.length===2);
  assert.equal(await page.evaluate(()=>JSON.stringify(state.sharing.cycles.find(c=>c.month===24322))),frozen);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("lf3-state")).sharing.receipts.length===2);await page.reload();await page.click("#cvSkip");await page.waitForTimeout(550);assert.equal(await page.evaluate(()=>state.sharing.receipts.length),2);
  await page.setViewportSize({width:1280,height:900});await page.locator("nav.tabs button").filter({hasText:"Compartilhamentos"}).click();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.click("#finanAssistant");await page.fill("#assistantQuestion","Quanto Ana me deve nos compartilhamentos?");await page.click("#assistantForm button");await page.waitForFunction(()=>document.getElementById("assistantHistory").textContent.includes("As participações de Ana Silva têm"));await page.click("#assistantClose");
  await page.screenshot({path:path.join(root,"..","sharing-desktop.png"),fullPage:false});
  await page.click("#finanOpen");await page.fill("#finanKey",fs.readFileSync(path.join(home,"access.key"),"utf8").trim());await page.click("#finanConnect button:not([type])");await page.waitForFunction(()=>document.getElementById("serverConnection").textContent==="Servidor conectado");
  await page.click("#finanUpload");await page.waitForFunction(()=>document.getElementById("finanStatus").textContent.includes("Cópia salva"));await page.locator("nav.tabs button").filter({hasText:"Compartilhamentos"}).click();await page.selectOption("#shSource","server");await page.waitForFunction(()=>document.getElementById("shMessage").textContent.includes("Cofre do servidor"));
  await page.click("#shReconcile");await page.waitForFunction(()=>document.getElementById("shMessage").textContent.includes("Cofre do servidor"));
  const remote=await page.evaluate(()=>window.finanAPI("sharing?month=24322"));assert.equal(remote.receipts.length,2);assert(remote.history.length>0);
  assert.deepEqual(errors,[]);console.log("OK Compartilhamentos 390/1280: cadastro, parcial, banco, pessoa, lembrete manual, demonstrativo, reversão, reajuste, persistência e cofre autenticado");
 }finally{await browser?.close();const exit=new Promise(r=>server.once("exit",r));server.kill("SIGTERM");await exit;fs.rmSync(home,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
