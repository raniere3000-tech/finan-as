// Tutoriais guiados: cada passo de cada tutorial precisa destacar um elemento visível, no celular e no computador.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});try{
 for(const width of [390,1280]){const page=await browser.newPage({viewport:{width,height:844}});await page.route('https://**/*',r=>r.abort());const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('file://'+path.join(__dirname,'..','index.html'));await page.waitForTimeout(600);
  assert(await page.isVisible('#cvIntro'),'primeira visita mostra a introdução');
  await page.click('.ci-choice[data-value=individual]');await page.click('.ci-choice[data-value=f]');await page.click('.ci-next');
  await page.getByRole('button',{name:/Ver o tutorial/}).click();await page.waitForTimeout(600);
  assert.equal(await page.evaluate(()=>state.journey.characters.selected),'capibella','mulher sozinha é acompanhada pela Capibella');
  assert(await page.isVisible('#ttLayer'),'tutorial abre pela introdução');await page.keyboard.press('Escape');
  for(const id of await page.evaluate(()=>capiluxTutorial.list())){await page.evaluate(id=>capiluxTutorial.start(id),id);await page.waitForTimeout(450);
   for(let k=0;;k++){const s=await page.evaluate(()=>({t:document.getElementById('ttTitle').textContent,spot:document.querySelector('.tt-spot').style.opacity,next:document.querySelector('.tt-next').textContent}));
    assert.equal(s.spot,'1',`${width}px · ${id} passo ${k+1} (${s.t}) destaca um elemento`);if(s.next==='Concluir'){await page.click('.tt-next');break;}await page.click('.tt-next');await page.waitForTimeout(400);}
   assert(await page.isVisible('.tt-menu'),'ao concluir oferece outros tutoriais');await page.keyboard.press('Escape');}
  await page.evaluate(()=>finanNavigate('orcamento'));await page.click('#v-orcamento .tt-help');await page.waitForTimeout(450);assert(await page.isVisible('#ttLayer'),'botão Como usar esta tela abre o tutorial');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'sem rolagem lateral');assert.deepEqual(errors,[]);await page.close();}
 console.log('OK tutoriais: introdução → tutorial, 7 tutoriais com todos os passos destacados, ajuda por tela, 390/1280');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
