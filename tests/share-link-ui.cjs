// "Usar em outro aparelho": link do app, link com o endereço do servidor (sem segredos) e recebimento por ?servidor=.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const HTML='file://'+path.join(__dirname,'..','index.html');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});try{
 const page=await browser.newPage({viewport:{width:390,height:844}});await page.route('https://**/*',r=>r.abort());const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(HTML);await page.waitForTimeout(600);await page.click('#cvSkip');await page.waitForTimeout(400);
 await page.evaluate(()=>finanNavigate('mais'));await page.click('text=Usar em outro aparelho');
 assert.equal(await page.inputValue('#slApp'),'https://raniere3000-tech.github.io/finan-as/');assert.equal(await page.locator('#slServer').count(),0,'sem servidor não há link de servidor');await page.click('#slClose');
 await page.goto(HTML+'?servidor='+encodeURIComponent('https://exemplo-teste.trycloudflare.com'));await page.waitForTimeout(700);
 assert.equal(await page.evaluate(()=>location.search),'','o parâmetro sai da barra de endereço');assert.equal(await page.evaluate(()=>finanConnection.url),'https://exemplo-teste.trycloudflare.com');
 await page.click('#cvSkip');await page.evaluate(()=>finanNavigate('servidor'));await page.click('.srv-share button');
 const link=await page.inputValue('#slServer');assert.equal(link,'https://raniere3000-tech.github.io/finan-as/?servidor=https%3A%2F%2Fexemplo-teste.trycloudflare.com');assert(!/key|senha|token|session/i.test(link),'o link não leva segredos');await page.click('#slClose');
 await page.goto(HTML+'?servidor='+encodeURIComponent('javascript:alert(1)'));await page.waitForTimeout(700);assert.equal(await page.evaluate(()=>finanConnection.url),'https://exemplo-teste.trycloudflare.com','endereço inválido é recusado');
 await page.goto(HTML+'?servidor='+encodeURIComponent('<img src=x onerror=window.__ataque=1>'));await page.waitForTimeout(700);assert.equal(await page.evaluate(()=>window.__ataque),undefined,'endereço com código não executa nada');assert.equal(await page.locator('#banner img').count(),0,'aviso não monta HTML com o endereço recebido');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);assert.deepEqual(errors,[]);
 console.log('OK usar em outro aparelho: link do app, link com endereço do servidor sem segredos, recebimento e recusa de endereço inválido');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
