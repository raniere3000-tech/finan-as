// Conversa com os Capis: boas-vindas, balões, sugestões que enviam, "digitando", respostas locais e fechar.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});try{
 for(const width of [390,1280]){const page=await browser.newPage({viewport:{width,height:844}});await page.route('https://**/*',r=>r.abort());const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('file://'+path.join(__dirname,'..','index.html'));await page.waitForTimeout(600);await page.click('#cvSkip');
  await page.evaluate(()=>{const t=new Date(),M=t.getFullYear()*12+t.getMonth(),d=(m,day)=>{const y=Math.floor(m/12),mo=m%12+1;return y+'-'+String(mo).padStart(2,'0')+'-'+String(day).padStart(2,'0');};selMonth=M;const L=[];
   for(const k of [3,2,1])L.push({id:'s'+k,date:d(M-k,1),desc:'Salário',val:5000,tipo:'Entrada',cat:'RECEITAS FIXAS',meio:'Pix'},{id:'n'+k,date:d(M-k,5),desc:'Netflix',val:39.9,tipo:'Saída',cat:'LAZER',meio:'Pix'});
   L.push({id:'s0',date:d(M,1),desc:'Salário',val:5000,tipo:'Entrada',cat:'RECEITAS FIXAS',meio:'Pix'},{id:'n0',date:d(M,2),desc:'Netflix',val:44.9,tipo:'Saída',cat:'LAZER',meio:'Pix'},{id:'tv',date:d(M,4),desc:'Televisão',val:300,tipo:'Saída',cat:'LAZER',meio:'Pix',parc:6});state.manuais=L;render();});
  await page.click('#finanAssistant');await page.waitForTimeout(300);
  assert.match(await page.textContent('#assistantHistory'),/Oi! Eu sou/,'boas-vindas');
  await page.locator('#fxChatSuggestions .cx-chip',{hasText:'Onde posso economizar?'}).click();
  assert(await page.isVisible('.cx-typing'),'mostra digitando');
  await page.waitForFunction(()=>/Netflix subiu de/.test(document.getElementById('assistantHistory').textContent));
  assert.equal(await page.locator('#assistantHistory .cx-msg.me').count(),1,'pergunta vira balão da pessoa');
  await page.fill('#assistantQuestion','Posso comprar algo de R$ 500 em 5x?');await page.click('#assistantForm button');
  await page.waitForFunction(()=>/Cabe/.test(document.getElementById('assistantHistory').lastElementChild?.textContent||''));
  await page.fill('#assistantQuestion','Quais parcelas tenho?');await page.keyboard.press('Enter');
  await page.waitForFunction(()=>/parcela/.test(document.getElementById('assistantHistory').lastElementChild?.textContent||''));
  assert(await page.locator('#assistantHistory .cx-msg.bot img, #assistantHistory .cx-msg-av').count()>=4,'respostas com o rosto do Capi');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await page.click('#assistantClose');assert.equal(await page.evaluate(()=>document.getElementById('assistantDialog').open),false,'✕ fecha');
  assert.deepEqual(errors,[]);await page.close();}
 console.log('OK conversa: boas-vindas, sugestões que enviam, digitando, economia, posso comprar, parcelas, avatares e fechar, 390/1280');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
