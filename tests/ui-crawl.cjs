// Varredura da interface: abre todas as telas no celular e no computador, clica em cada botão seguro
// e confere erros de JavaScript, rolagem lateral, botões sem nome, imagens quebradas e alvos de toque pequenos.
// Botões que apagam, revogam, saem, restauram, importam, exportam ou abrem arquivos não são clicados.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const HTML='file://'+path.join(__dirname,'..','index.html');
const PERIGO=/excluir|apagar|remov|revog|sair|desconect|tirar|restaur|limpar|esque|zerar|descart|redefin|reset|delet|encerr|bloquear|desfaz|revert|substitu|importar|exportar|baixar|download|backup|c[óo]pia|pasta|arquivo|enviar|compartilh|copiar|conectar|reconectar|salvar|confirmar|aplicar|aceitar|recusar|aprovar|criar|gerar|registrar|lançar|executar|rodar|pesquisar|atualizar|sincron|desativar|ativar|desligar|ligar|conclu|finaliz|pagar|liquidar|transfer|entrar|instalar|trocar|mudar|definir|ajustar|enviar|ver prévia|testar|autorizar/i;
const SEED=()=>{selMonth=24322;state.manuais=[{id:'in',date:'2026-11-01',desc:'Salário',val:5000,tipo:'Entrada',cat:'SALÁRIO',meio:'Pix'},{id:'out',date:'2026-11-02',desc:'Mercado',val:820,tipo:'Saída',cat:'OUTROS',meio:'Nubank|1234',parc:6},{id:'o2',date:'2026-11-05',desc:'Aluguel',val:1500,tipo:'Saída',cat:'HABITAÇÃO',meio:'Pix'}];state.cartoes={'Nubank|1234':{fech:10,venc:18}};state.invest=[{id:'iv',nome:'Reserva',inst:'Nubank',tipo:'Tesouro Direto',meta:'Reserva',v:{24321:1000,24322:1200}}];state.alvos={Reserva:{alvo:5000,prazo:'2027-11'}};render();};
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});const problemas=[];let cliques=0,telas=0;
 try{for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}});await page.route('https://**/*',r=>r.abort());
  const erros=[];page.on('pageerror',e=>erros.push(e.message));page.on('dialog',d=>d.dismiss().catch(()=>{}));page.on('download',d=>d.cancel().catch(()=>{}));page.on('filechooser',()=>{});
  await page.goto(HTML);await page.waitForTimeout(600);await page.click('#cvSkip');await page.waitForTimeout(500);await page.evaluate(SEED);
  const rotas=await page.evaluate(()=>[...new Set([...document.querySelectorAll('[data-fx-route],[data-route]')].map(e=>e.dataset.fxRoute||e.dataset.route).concat(['journey','world','mais','personalizacao','servidor','seguranca','sistema','integracoes','relatorios','dados','aprendizagem','pesquisa']))].filter(Boolean));
  const limpar=async()=>{await page.keyboard.press('Escape').catch(()=>{});await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.getElementById('ttLayer')?.remove();document.body.classList.remove('tt-on');const dw=document.getElementById('dwX');if(dw&&!document.getElementById('drawer').hidden)dw.click();const c=document.getElementById('cover');if(c&&!c.hidden){c.hidden=true;c.classList.add('out');}});};
  const vistoria=async rota=>{const r=await page.evaluate(w=>{const vis=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]');};const out={larg:document.documentElement.scrollWidth>w+1,semNome:[],imgs:[],pequenos:[]};
    for(const b of document.querySelectorAll('button,[role=button],a[href]')){if(!vis(b)||b.closest('#ttLayer'))continue;const nome=(b.getAttribute('aria-label')||b.textContent||b.title||'').trim()||b.querySelector('img[alt]')?.alt;if(!nome&&!b.closest('.world-grid'))out.semNome.push(b.id||b.className||b.outerHTML.slice(0,60));const q=b.getBoundingClientRect();if(w<600&&(q.width<24||q.height<24)&&!b.closest('.world-grid,.fx-chart,.sheet'))out.pequenos.push((nome||b.id||'').slice(0,40)+` ${Math.round(q.width)}x${Math.round(q.height)}`);}
    for(const i of document.querySelectorAll('img')){if(vis(i)&&i.complete&&i.naturalWidth===0&&!/^https?:/.test(i.getAttribute('src')||''))out.imgs.push(i.getAttribute('src')?.slice(0,60));}return out;},width);
   if(r.larg)problemas.push(`${width}px ${rota}: rolagem lateral`);for(const s of r.semNome)problemas.push(`${width}px ${rota}: botão sem nome (${s})`);for(const s of r.imgs)problemas.push(`${width}px ${rota}: imagem quebrada ${s}`);for(const s of r.pequenos)problemas.push(`${width}px ${rota}: alvo de toque pequeno "${s}"`);};
  for(const rota of rotas){
   await limpar();await page.evaluate(r=>finanNavigate(r),rota);await page.waitForTimeout(250);telas++;await vistoria(rota);
   const alvos=await page.evaluate(perigo=>{const re=new RegExp(perigo,'i'),vis=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&!e.closest('[hidden]')&&!e.disabled;};
    const area=document.querySelector('.view:not([hidden]),section[id^="fx-"]:not([hidden]),#finanPanel:not([hidden]),#morePanel:not([hidden])')?.closest('main')||document.querySelector('main');
    return [...area.querySelectorAll('button')].filter(b=>vis(b)&&!b.closest('nav,#primaryNav,.world-grid,.journey-answer,.sheet')&&b.type!=='submit'&&!re.test((b.getAttribute('aria-label')||'')+' '+b.textContent+' '+b.id)).map((b,i)=>{b.dataset.crawl=String(i);return i;}).slice(0,30);},PERIGO.source);
   for(const i of alvos){const b=page.locator(`[data-crawl="${i}"]`);if(!await b.count()||!await b.isVisible().catch(()=>false))continue;const nome=((await b.textContent())||'').trim().slice(0,40);
    const antes=erros.length;await b.click({timeout:2500}).catch(()=>{});cliques++;await page.waitForTimeout(120);
    if(erros.length>antes)problemas.push(`${width}px ${rota}: erro ao clicar "${nome}": ${erros.slice(antes).join(' | ').slice(0,200)}`);
    if(await page.evaluate(w=>document.documentElement.scrollWidth>w+1,width))problemas.push(`${width}px ${rota}: rolagem lateral depois de "${nome}"`);
    await limpar();if(await page.evaluate(r=>location.hash.slice(1)!==r,rota)){await page.evaluate(r=>finanNavigate(r),rota);await page.waitForTimeout(150);}}
  }
  // Navegação principal: cada botão leva a uma tela com título visível.
  for(const b of await page.locator(width<900?'#primaryNav button:visible':'nav.tabs button[data-fx-route]:visible').all()){await limpar();const nome=(await b.textContent()).trim();await b.click();await page.waitForTimeout(200);if(!await page.evaluate(()=>[...document.querySelectorAll('h1')].some(h=>h.getBoundingClientRect().height>0)))problemas.push(`${width}px menu "${nome}": tela sem título`);}
  for(const e of erros)if(!problemas.some(p=>p.includes(e.slice(0,60))))problemas.push(`${width}px erro de JavaScript: ${e.slice(0,200)}`);
  await page.close();}
 }finally{await browser.close();}
 const unicos=[...new Set(problemas)];console.log(unicos.join('\n')||'(nenhum problema)');console.log(`Telas vistoriadas: ${telas} · botões clicados: ${cliques}`);
 assert.equal(unicos.length,0,unicos.length+' problemas na interface');console.log('OK varredura: todas as telas e botões seguros em 390px e 1280px sem erros');
})().catch(e=>{console.error(e.message);process.exitCode=1;});
