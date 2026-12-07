// Início estilo app de banco e lançamento rápido pelo botão +.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});try{
 for(const width of [390,1280]){const page=await browser.newPage({viewport:{width,height:844}});await page.route('https://**/*',r=>r.abort());const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('file://'+path.join(__dirname,'..','index.html'));await page.waitForTimeout(600);await page.click('#cvSkip');await page.waitForTimeout(300);
  assert(await page.isVisible('#cxHome .cx-empty'),'sem dados, o Início convida a começar');
  await page.evaluate(()=>{selMonth=24322;state.manuais=[{id:'a',date:'2026-10-01',desc:'Salário',val:4000,tipo:'Entrada',cat:'RECEITAS FIXAS',meio:'Pix'},{id:'b',date:'2026-11-01',desc:'Salário',val:5000,tipo:'Entrada',cat:'RECEITAS FIXAS',meio:'Pix'},{id:'c',date:'2026-11-05',desc:'Aluguel',val:1500,tipo:'Saída',cat:'HABITAÇÃO',meio:'Pix'},{id:'d',date:'2026-11-08',desc:'Cinema',val:100,tipo:'Saída',cat:'LAZER',meio:'Pix'}];render();});
  await page.waitForTimeout(900);
  assert.equal((await page.textContent('#cxHome .cx-big')).replace(/\s/g,' '),'R$ 3.400,00','sobrou = entrou − saiu');
  assert.match(await page.textContent('#cxHome .cx-delta'),/600,00 a menos que outubro/);
  assert.equal(await page.locator('#cxHome .cx-cats li').count(),2);assert.equal(await page.locator('#cxHome .cx-moves li').count(),3);
  assert(await page.isVisible('#cxMeses svg'),'gráfico mês a mês no Início');assert.equal(await page.locator('#cxMeses .cx-col').count(),2,'outubro e novembro no gráfico');
  assert(await page.isVisible('#cxCom'),'orçamento comprometido no Início');assert(await page.isVisible('#cxEco'),'sugestões de economia no Início');
  await page.click('#cxMeses .cx-col[data-m="24321"]');await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>selMonth),24321,'tocar na barra troca o mês');await page.evaluate(()=>{selMonth=24322;render();});await page.waitForTimeout(400);
  assert(!(await page.isVisible('#fxDashboard')),'análise completa começa recolhida');
  await page.click('#cxFullToggle');assert(await page.isVisible('#fxDashboard'),'análise completa abre');await page.click('#cxFullToggle');
  await page.click('#cxHome .cx-buy summary');await page.fill('#cxPreco','1.200,00');await page.selectOption('#cxParcelas','12');assert(await page.isVisible('#cxHome .cx-answer.cabe'),'Posso comprar responde com a sobra média');
  await page.click(width<900?'#primaryNav button.add':'nav.tabs .tab.add');await page.waitForTimeout(350);assert(await page.isVisible('#cxSheet'),'o + abre a folha');
  assert(await page.locator('.cx-save').isDisabled(),'salvar só com valor, descrição e categoria');
  await page.fill('#cxValor','45,90');await page.fill('#cxDesc','Padaria');await page.locator('[aria-label=Categoria] .cx-chip',{hasText:'Lazer'}).click();await page.fill('#cxData','2026-11-20');await page.dispatchEvent('#cxData','change');
  await page.click('.cx-save');await page.waitForTimeout(1000);
  assert(await page.evaluate(()=>state.manuais.some(m=>m.desc==='Padaria'&&m.val===45.9&&m.cat==='LAZER'&&m.tipo==='Saída')),'gasto salvo');
  assert.equal(await page.locator('#cxSheet').count(),0,'folha fecha depois de salvar');assert.equal((await page.textContent('#cxHome .cx-big')).replace(/\s/g,' '),'R$ 3.354,10','Início atualiza');
  await page.click('#cxHome .cx-short:nth-child(2)');await page.waitForTimeout(300);assert.equal(await page.textContent('#cxSheetTitle'),'Nova receita');await page.keyboard.press('Escape');await page.waitForTimeout(300);assert.equal(await page.locator('#cxSheet').count(),0,'Esc fecha a folha');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'sem rolagem lateral');assert.deepEqual(errors,[]);await page.close();}
 console.log('OK Início: sobrou, comparação, categorias, movimentações, análise recolhida, lançamento rápido pelo + e atalhos, 390/1280');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
