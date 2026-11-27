const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  for(const width of [390,1280]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.route("https://**/*",r=>r.abort());
   await page.goto("file://"+path.join(__dirname,"..","index.html"));
   await page.click("#cvSkip");
   await page.waitForTimeout(550);
   if(width===390){
    assert.equal(await page.locator("#primaryNav button").count(),5);
    await page.click('#primaryNav [data-route="inteligencia"]');
    assert(await page.isVisible("#finanPanel"));
    await page.click('#primaryNav [data-route="mais"]');
    assert(await page.isVisible("#morePanel"));
    await page.click('#primaryNav [data-route="cartoes"]');
    assert(await page.isVisible("#financeNav"));
    await page.click('#primaryNav [data-route="lancamentos"]');
   }else await page.evaluate(()=>go("lancamentos"));
   await page.fill("#freeEntryText","Mercado R$ 85,90");
   await page.click('#freeEntryForm button');
   assert.equal(await page.evaluate(()=>state.manuais.length),0);
   await page.click("#freeEntryPreview button");
   assert.equal(await page.evaluate(()=>state.manuais[0].val),85.9);
   await page.click("#finanAssistant");
   await page.fill("#assistantQuestion","Quanto gastei?");
   await page.click("#assistantForm button");
   assert((await page.textContent("#assistantHistory")).includes("85,90"));
   await page.click("#assistantClose");
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);
   await page.screenshot({path:"/tmp/finan-"+width+".png",fullPage:true});
   console.log("OK navegação, prévia, confirmação, assistente e largura",width);
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
