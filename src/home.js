// Início no estilo app de banco + lançamento rápido em folha + animações discretas.
// O Início antigo continua inteiro, recolhido em "Ver análise completa".
(function(){
 const U=FinanUI,n=U.node,el=id=>document.getElementById(id);
 const view=el('v-resumo');if(!view)return;
 const calmo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const CORES=['#2F7A3B','#D9843A','#E86F94','#2B6497','#7A3A6A','#E0A526','#4F8F87','#9A6B3F'];
 const nomeBonito=t=>String(t||'Outros').toLowerCase().replace(/(^|\s)(\S)/g,(m,a,b)=>a+b.toUpperCase()).replace(/\s(E|De|Da|Do|Das|Dos)\s/g,s=>s.toLowerCase());
 const valor=v=>BRL.format(Math.round(v*100)/100);
 const mesNome=m=>(typeof MLONG!=='undefined'?MLONG[((m%12)+12)%12]:'').toLowerCase();
 const doMes=m=>ITEMS.filter(i=>inM(i,m));
 const soma=(lista,f)=>lista.filter(f).reduce((s,i)=>s+(+i.val||0),0);

 // ---------- números que contam ----------
 let ultimoValor=null;
 function contar(alvo,fim,fmt=valor){const ini=ultimoValor??0;ultimoValor=fim;if(calmo()||ini===fim){alvo.textContent=fmt(fim);return;}const t0=performance.now(),dur=650;const passo=t=>{const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);alvo.textContent=fmt(ini+(fim-ini)*e);if(p<1)requestAnimationFrame(passo);};requestAnimationFrame(passo);}

 // ---------- Início ----------
 const home=n('section',{id:'cxHome','aria-label':'Resumo do mês'});view.prepend(home);view.classList.add('cx-compact');
 const toggle=n('button',{type:'button',id:'cxFullToggle',class:'cx-full'},['Ver análise completa']);
 toggle.onclick=()=>{const aberto=view.classList.toggle('cx-compact')===false;toggle.textContent=aberto?'Esconder análise completa':'Ver análise completa';toggle.setAttribute('aria-expanded',String(aberto));if(aberto)home.nextElementSibling?.scrollIntoView({behavior:calmo()?'auto':'smooth'});};
 toggle.setAttribute('aria-expanded','false');
 function rosca(fatias,total){const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 42 42');svg.setAttribute('class','cx-donut');svg.setAttribute('aria-hidden','true');let acc=0;
  const base=document.createElementNS(ns,'circle');Object.entries({cx:21,cy:21,r:15.9,fill:'none',stroke:'var(--soft)','stroke-width':6}).forEach(([k,v])=>base.setAttribute(k,v));svg.append(base);
  fatias.forEach((f,i)=>{const pct=total?f.v/total*100:0,c=document.createElementNS(ns,'circle');Object.entries({cx:21,cy:21,r:15.9,fill:'none',stroke:f.cor,'stroke-width':6,'stroke-dasharray':`${Math.max(0,pct-.6)} ${100-Math.max(0,pct-.6)}`,'stroke-dashoffset':String(25-acc),style:`--d:${i*70}ms`}).forEach(([k,v])=>c.setAttribute(k,v));acc+=pct;svg.append(c);});return svg;}
 function vazio(){return n('div',{class:'cx-card cx-empty'},[n('img',{src:FinanCharacters.sprite(state.journey?.characters?.selected==='capibella'?'capibella':'capi','anotando','revised'),alt:'',width:96,height:96}),n('div',{},[n('h2',{text:'Vamos começar?'}),n('p',{text:'Anote seu primeiro gasto ou traga a fatura do cartão. O resumo do mês aparece aqui.'}),n('div',{class:'cx-row'},[U.button('Anotar um gasto',()=>abrir('Saída'),'primary'),U.button('Trazer fatura',()=>el('bDir')?.click())])])]);}
 function paint(){
  if(!view.isConnected||view.hidden)return;const m=selMonth,cur=doMes(m),ant=doMes(m-1);
  const entrou=soma(cur,i=>!isOut(i)),saiu=soma(cur,isOut),sobrou=entrou-saiu,sobrouAnt=soma(ant,i=>!isOut(i))-soma(ant,isOut);
  const nome=state.journey?.answers?.perfil01?.value;
  home.replaceChildren(n('p',{class:'cx-hello',text:(nome?'Oi, '+nome+'! ':'')+'Seu mês de '+mesNome(m)+':'}));
  if(!cur.length){home.append(vazio(),atalhos(),toggle);return;}
  // destaque
  const big=n('strong',{class:'cx-big cx-money','aria-live':'polite'});const dif=sobrou-sobrouAnt,temAnt=ant.length>0;
  const uso=entrou>0?Math.min(100,Math.round(saiu/entrou*100)):(saiu>0?100:0);
  const barra=n('div',{class:'cx-bar',role:'meter','aria-valuemin':'0','aria-valuemax':'100','aria-valuenow':String(uso),'aria-label':'Parte do que entrou que já foi gasta'},[n('i',{style:'width:'+uso+'%'})]);
  home.append(n('div',{class:'cx-card cx-hero'+(sobrou<0?' neg':'')},[
   n('span',{class:'cx-label',text:sobrou<0?'Faltou em '+mesNome(m):'Sobrou em '+mesNome(m)}),big,
   temAnt?n('span',{class:'cx-delta '+(dif>=0?'up':'down'),text:(dif>=0?'▲ ':'▼ ')+valor(Math.abs(dif))+(dif>=0?' a mais':' a menos')+' que '+mesNome(m-1)}):null,
   barra,n('p',{class:'cx-bartext',text:entrou>0?'Você já usou '+uso+'% do que entrou':'Nenhuma entrada registrada neste mês'}),
   n('div',{class:'cx-io'},[n('div',{},[n('small',{text:'Entrou'}),n('b',{class:'cx-money in',text:valor(entrou)})]),n('div',{},[n('small',{text:'Saiu'}),n('b',{class:'cx-money out',text:valor(saiu)})])])]));
  const tamanho=valor(Math.abs(sobrou)).length;big.classList.toggle('long',tamanho>13);big.classList.toggle('xlong',tamanho>16);
  contar(big,Math.abs(sobrou));
  home.append(atalhos());
  // avisos dos agentes (só aparecem quando há algo a dizer)
  const SK=window.FinanAgentSkills,avisos=[];
  if(SK){try{const r=SK.spendingPace(ITEMS,m,new Date());if(r.status==='acima')avisos.push(['atencao','No ritmo atual, você gasta '+valor(r.projectedCents/100)+' em '+mesNome(m)+': '+valor(r.differenceCents/100)+' acima da sua média.',r.dailyAverageToMatchCents?'Para ficar na média, o limite é '+valor(r.dailyAverageToMatchCents/100)+' por dia até o fim do mês.':'Você já passou da sua média do mês: segure os gastos que não são essenciais até virar o mês.']);else if(r.status==='abaixo'&&r.day>=10)avisos.push(['comemoracao','Você está gastando menos que a sua média neste mês. Continue assim!','Projeção: '+valor(r.projectedCents/100)+' (média '+valor(r.averageCents/100)+').']);}catch(e){}
   try{for(const h of SK.priceHikes(ITEMS,m,merchant).slice(0,2))avisos.push(['investigacao',nomeBonito(h.merchant)+' ficou mais caro: '+valor(h.previousCents/100)+' → '+valor(h.currentCents/100)+'.','São '+valor(h.annualImpactCents/100)+' a mais por ano. Vale conferir o plano ou renegociar.']);}catch(e){}}
  if(avisos.length){const quem=state.journey?.characters?.selected==='capibella'?'capibella':'capi';home.append(n('div',{class:'cx-card cx-alerts',role:'status'},[n('h2',{text:'Avisos dos agentes'}),...avisos.map(([e,t,d])=>n('div',{class:'cx-alert'},[n('img',{src:FinanCharacters.sprite(quem,e,'revised'),alt:'',width:44,height:44}),n('p',{},[n('b',{text:t}),d?n('small',{text:d}):null])]))]));}
  // painel: gasto mês a mês e orçamento comprometido
  try{home.append(cardMeses(m),cardComprometido(m));}catch(e){console.warn(e);}
  // para onde foi
  const porCat={};for(const i of cur.filter(isOut))porCat[i.cat||'OUTROS']=(porCat[i.cat||'OUTROS']||0)+(+i.val||0);
  let fat=Object.entries(porCat).sort((a,b)=>b[1]-a[1]).map(([c,v],k)=>({c,v,cor:CORES[k%CORES.length]}));
  if(fat.length>5){const resto=fat.slice(4).reduce((s,f)=>s+f.v,0);fat=fat.slice(0,4).concat({c:'Outros',v:resto,cor:'#9AA39A'});}
  if(fat.length){const card=n('div',{class:'cx-card'},[n('div',{class:'cx-head'},[n('h2',{text:'Para onde foi'}),n('span',{class:'cx-muted',text:valor(saiu)})])]),wrap=n('div',{class:'cx-where'});
   const centro=n('div',{class:'cx-donutbox'},[rosca(fat,saiu),n('div',{class:'cx-donutc'},[n('b',{text:Math.round(fat[0].v/saiu*100)+'%'}),n('small',{text:nomeBonito(fat[0].c)})])]);
   const lista=n('ul',{class:'cx-cats'});fat.forEach((f,k)=>lista.append(n('li',{style:'--d:'+(k*60)+'ms'},[n('i',{style:'background:'+f.cor}),n('span',{text:nomeBonito(f.c)}),n('b',{class:'cx-money',text:valor(f.v)}),n('em',{},[n('u',{style:'width:'+Math.max(3,Math.round(f.v/fat[0].v*100))+'%;background:'+f.cor})])])));
   wrap.append(centro,lista);card.append(wrap);home.append(card);}
  try{home.append(cardEconomia(m));}catch(e){console.warn(e);}
  // últimas movimentações
  const ult=cur.slice().sort((a,b)=>(b.date?.getTime?.()||Date.parse(b.date)||0)-(a.date?.getTime?.()||Date.parse(a.date)||0)).slice(0,5);
  const lista=n('ul',{class:'cx-moves'});ult.forEach((i,k)=>{const sai=isOut(i),cor=sai?(fat.find(f=>f.c===i.cat)?.cor||'#9AA39A'):'#2F7A3B',d=i.date instanceof Date?i.date:new Date(i.date);
   lista.append(n('li',{style:'--d:'+(k*50)+'ms'},[n('span',{class:'cx-ico',style:'background:'+cor,text:(i.desc||'?').trim().charAt(0).toUpperCase()}),n('div',{},[n('b',{text:i.desc||'Sem descrição'}),n('small',{text:(isNaN(d)?'':d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})+' · ')+nomeBonito(i.sub||i.cat)})]),n('strong',{class:'cx-money '+(sai?'out':'in'),text:(sai?'−':'+')+valor(+i.val||0)})]));});
   home.append(posso());
  home.append(n('div',{class:'cx-card'},[n('div',{class:'cx-head'},[n('h2',{text:'Últimas movimentações'}),U.button('Ver todas',()=>finanNavigate('transacoes'),'cx-link')]),lista]),toggle);
 }

 // ---------- painel: gasto mês a mês ----------
 const NS='http://www.w3.org/2000/svg';
 const svgEl=(t,a={},txt)=>{const e=document.createElementNS(NS,t);for(const[k,v]of Object.entries(a))e.setAttribute(k,v);if(txt!=null)e.textContent=txt;return e;};
 const curto=v=>v>=1000?(v/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil':Math.round(v).toLocaleString('pt-BR');
 const gastoMes=x=>soma(doMes(x),isOut),entradaMes=x=>soma(doMes(x),i=>!isOut(i));
 const abrevMes=x=>(typeof fmtM==='function'?fmtM(x):String(x)).split('/')[0];
 function cardMeses(m){
  const todos=typeof monthsAll==='function'?monthsAll():[];const comDado=todos.filter(x=>x<=m&&(gastoMes(x)>0||entradaMes(x)>0));
  const ini=Math.max(comDado.length?Math.min(...comDado):m,m-5);const futuros=[1,2,3].map(k=>m+k).filter(x=>gastoMes(x)>0);
  const ms=[];for(let x=ini;x<=m;x++)ms.push(x);ms.push(...futuros);
  const outs=ms.map(gastoMes),ins=ms.map(entradaMes),temIn=ins.some(v=>v>0);
  const passados=ms.map((x,k)=>({x,v:outs[k]})).filter(o=>o.x<=m&&o.v>0),media=passados.length>=2?passados.reduce((s,o)=>s+o.v,0)/passados.length:0;
  const largo=innerWidth>=900,W=largo?720:340,H=largo?230:200,pl=8,pr=8,pt=26,pb=26,ih=H-pt-pb,bw=(W-pl-pr)/ms.length,max=Math.max(...outs,...ins,media,1)*1.1,y=v=>pt+ih*(1-v/max);
  const nb=temIn?2:1,w=Math.max(6,Math.min(temIn?16:28,bw*.74/nb)),gap=temIn?3:0;
  const svg=svgEl('svg',{viewBox:`0 0 ${W} ${H}`,class:'cx-chart',role:'img','aria-label':'Entradas e gastos dos últimos meses'});
  const kSel=ms.indexOf(m);if(kSel>=0)svg.append(svgEl('rect',{x:pl+kSel*bw+1,y:4,width:bw-2,height:H-8,rx:10,fill:'var(--soft)'}));
  svg.append(svgEl('line',{x1:pl,x2:W-pr,y1:y(0),y2:y(0),stroke:'var(--line)'}));
  const barra=(X,v,cor)=>{const h=ih*v/max;if(h<=0)return null;const r=Math.min(4,w/2,h);return svgEl('path',{d:`M${X},${y(0)}V${y(v)+r}Q${X},${y(v)} ${X+r},${y(v)}H${X+w-r}Q${X+w},${y(v)} ${X+w},${y(v)+r}V${y(0)}Z`,fill:cor});};
  ms.forEach((x,k)=>{const fut=x>m,cx=pl+k*bw+bw/2;let X=cx-(nb*w+(nb-1)*gap)/2;const g=svgEl('g',{class:'cx-col','data-m':String(x)});
   if(temIn){const b=barra(X,ins[k],'var(--in)');if(b)g.append(b);X+=w+gap;}
   const b=barra(X,outs[k],fut?'var(--out-soft)':'var(--out)');if(b)g.append(b);
   if(x===m&&outs[k]>0)g.append(svgEl('text',{x:X+w/2,y:Math.max(12,y(outs[k])-5),'text-anchor':'middle','font-size':11,'font-weight':700,fill:'var(--out)'},curto(outs[k])));
   g.append(svgEl('text',{x:cx,y:H-8,'text-anchor':'middle','font-size':11,fill:x===m?'var(--ink)':'var(--muted)','font-weight':x===m?700:400},abrevMes(x)));
   const alvo=svgEl('rect',{x:pl+k*bw,y:0,width:bw,height:H,fill:'transparent'});alvo.append(svgEl('title',{},`${typeof fmtMLong==='function'?fmtMLong(x):x}${fut?' (já comprometido)':''}: gastos ${valor(outs[k])}${temIn&&!fut?', entradas '+valor(ins[k]):''}`));g.append(alvo);
   g.addEventListener('click',()=>{if(x!==selMonth){selMonth=x;render();}});svg.append(g);});
  if(media>0){svg.append(svgEl('line',{x1:pl,x2:W-pr,y1:y(media),y2:y(media),stroke:'var(--ink)','stroke-width':1,'stroke-dasharray':'4 4',opacity:.6}));svg.append(svgEl('text',{x:W-pr,y:y(media)-4,'text-anchor':'end','font-size':10,fill:'var(--muted)'},'média'));}
  const gAt=gastoMes(m),dif=media>0?gAt-media:0;
  const leg=n('div',{class:'cx-legend'},[temIn?n('span',{},[n('i',{style:'background:var(--in)'}),'Entradas']):null,n('span',{},[n('i',{style:'background:var(--out)'}),'Gastos']),futuros.length?n('span',{},[n('i',{style:'background:var(--out-soft)'}),'Já comprometido']):null,media>0?n('span',{},[n('i',{class:'dash'}),'Média '+valor(media)]):null]);
  return n('div',{class:'cx-card cx-wide',id:'cxMeses'},[n('div',{class:'cx-head'},[n('h2',{text:'Gasto mês a mês'}),n('span',{class:'cx-muted',text:valor(gAt)})]),
   media>0?n('p',{class:'cx-note '+(dif>0?'down':'up'),text:dif>0?`Em ${mesNome(m)} você gastou ${valor(dif)} acima da sua média.`:`Em ${mesNome(m)} você gastou ${valor(-dif)} abaixo da sua média.`}):null,
   svg,leg]);
 }
 // ---------- painel: orçamento comprometido ----------
 function cardComprometido(m){
  const fut=ITEMS.filter(i=>!i.ign&&isOut(i)&&(i.mEnd!=null?i.mEnd:i.m)>m),ult=fut.reduce((x,i)=>Math.max(x,i.mEnd!=null?i.mEnd:i.m),m);
  const meses=[];for(let x=m+1;x<=ult;x++){const v=gastoMes(x);if(v>0)meses.push({x,v});}
  const total=meses.reduce((s,o)=>s+o.v,0),card=n('div',{class:'cx-card cx-com',id:'cxCom'},[n('div',{class:'cx-head'},[n('h2',{text:'Orçamento comprometido'}),total>0?U.button('Detalhes',()=>{try{dwAbrir('kCom');}catch(e){}},'cx-link'):null])]);
  if(!total){card.append(n('p',{class:'cx-muted',text:'Nada comprometido nos próximos meses. Nenhuma parcela por vir.'}));return card;}
  card.append(n('strong',{class:'cx-money cx-mid',text:valor(total)}),n('p',{class:'cx-sub',text:`em parcelas e lançamentos que já caem de ${mesNome(m+1)} até ${mesNome(ult)}${Math.floor(ult/12)!==Math.floor(m/12)?' de '+Math.floor(ult/12):''}.`}));
  const max=Math.max(...meses.map(o=>o.v)),lista=n('ul',{class:'cx-fut'});
  meses.slice(0,6).forEach((o,k)=>lista.append(n('li',{style:'--d:'+(k*60)+'ms'},[n('span',{text:abrevMes(o.x)}),n('em',{},[n('u',{style:'width:'+Math.max(3,Math.round(o.v/max*100))+'%'})]),n('b',{class:'cx-money',text:valor(o.v)})])));
  if(meses.length>6)lista.append(n('li',{class:'cx-more-row'},[n('small',{text:`e mais ${meses.length-6} ${meses.length-6===1?'mês':'meses'}`})]));
  card.append(lista);
  try{const D=diagCalc(m),lib=D.lib.filter(o=>o.x>m);if(lib.length){const pr=lib[0];card.append(n('p',{class:'cx-free'},['🎉 Em ',n('b',{text:mesNome(pr.x)}),` acabam parcelas e sobram `,n('b',{text:valor(pr.v)+' a mais por mês'}),'.']));}}catch(e){}
  return card;
 }
 // ---------- painel: sugestões de economia ----------
 function cardEconomia(m){
  const quem=state.journey?.characters?.selected==='capibella'?'capibella':'capi';
  const D=diagCalc(m),tot=D.sugs.reduce((s,o)=>s+o.v,0),ass=D.ass.reduce((s,o)=>s+o.v,0);
  const abrirDiag=()=>{if(view.classList.contains('cx-compact'))toggle.click();diagOn=true;rDiag(selMonth);el('rDiag')?.scrollIntoView({behavior:calmo()?'auto':'smooth',block:'start'});};
  const card=n('div',{class:'cx-card cx-eco',id:'cxEco'},[n('div',{class:'cx-head'},[n('h2',{text:'Onde dá para economizar'}),n('img',{src:FinanCharacters.sprite(quem,'economia','revised'),alt:'',width:44,height:44})])]);
  if(tot>=1){card.append(n('p',{class:'cx-sub'},['Dá para sobrar até ',n('b',{class:'cx-money in',text:valor(tot)+' por mês'}),` (${valor(tot*12)} no ano):`]));
   const lista=n('ol',{class:'cx-sugs'});D.sugs.slice(0,4).forEach(o=>lista.append(n('li',{},[n('span',{},[n('b',{text:nomeBonito(o.sub||o.cat)}),n('small',{text:o.why+(o.nv==='facil'?' · fácil':o.nv==='medio'?' · médio':'')})]),n('strong',{class:'cx-money in',text:valor(o.v)})])));card.append(lista);}
  else card.append(n('p',{class:'cx-sub',text:'Não achei cortes claros neste mês. Seus gastos estão parecidos com os meses anteriores.'}));
  const extras=[];if(ass>0)extras.push(`Assinaturas e cobranças todo mês: ${valor(ass)} (${valor(ass*12)} no ano).`);
  if(D.evit6>0)extras.push(`Juros, multas e tarifas nos últimos 6 meses: ${valor(D.evit6)}.`);
  if(extras.length)card.append(n('ul',{class:'cx-eco-extra'},extras.map(t=>n('li',{text:t}))));
  card.append(U.button('Ver diagnóstico completo e simulador',abrirDiag,'cx-link'));
  return card;
 }
 function posso(){
  const preco=n('input',{id:'cxPreco',inputmode:'decimal',placeholder:'Preço, ex.: 1.200,00','aria-label':'Preço da compra',autocomplete:'off'}),parc=n('select',{id:'cxParcelas','aria-label':'Parcelas'});for(let k=1;k<=24;k++)parc.append(n('option',{value:String(k),text:k===1?'À vista':k+'x'}));
  const out=n('div',{class:'cx-answer',role:'status','aria-live':'polite'});
  const calc=()=>{const t=preco.value.replace(/[^\d,.]/g,''),v=t.includes(',')?parseFloat(t.replace(/\./g,'').replace(',','.')):parseFloat(t);if(!(v>0)){out.replaceChildren();return;}
   try{const r=FinanAgentSkills.affordability(ITEMS,selMonth,{priceCents:Math.round(v*100),installments:+parc.value});out.className='cx-answer '+r.verdict;out.replaceChildren(n('b',{text:r.verdict==='cabe'?'Cabe ✓':r.verdict==='aperta'?'Cabe, mas aperta':r.verdict==='nao-cabe'?'Não cabe agora':'Faltam dados'}),n('p',{text:r.message}),r.averageFreeCents!==undefined?n('small',{text:(r.installments>1?r.installments+'x de '+valor(r.installmentCents/100):'À vista '+valor(r.installmentCents/100))+' · sua sobra média: '+valor(r.averageFreeCents/100)+' · depois da compra: '+valor(r.freeAfterCents/100)+(r.committedNextMonthCents?' · parcelas que já continuam: '+valor(r.committedNextMonthCents/100):'')}):null);}catch(e){out.textContent=e.message;}};
  preco.oninput=calc;parc.onchange=calc;
  return n('details',{class:'cx-card cx-buy'},[n('summary',{},[n('b',{text:'Posso comprar isso?'}),n('small',{text:'Veja se a parcela cabe na sua sobra média.'})]),n('div',{class:'cx-buyrow'},[preco,parc]),out]);
 }
 function atalhos(){const a=(ico,t,run)=>n('button',{type:'button',class:'cx-short',onclick:run},[n('span',{},[U.icon(ico)]),t]);
  return n('div',{class:'cx-shorts'},[a('out','Gasto',()=>abrir('Saída')),a('in','Receita',()=>abrir('Entrada')),a('file','Fatura',()=>el('bDir')?.click()),a('target','Metas',()=>finanNavigate('metas'))]);}
 // repinta junto com o app
 const original=window.render;if(typeof original==='function'){window.render=function(){const r=original.apply(this,arguments);try{paint();}catch(e){console.warn(e);}return r;};}
 paint();

 // ---------- lançamento rápido ----------
 let sheet=null;
 function abrir(tipo='Saída'){
  sheet?.remove();let catTocada=false,catSel='',subSel='',meio='Pix',quando=isoD(new Date()),parc=1;
  const ent=tipo==='Entrada';
  const valorIn=n('input',{id:'cxValor',inputmode:'decimal',autocomplete:'off',placeholder:'0,00','aria-label':'Valor em reais',maxlength:14});
  const descs=[...new Set((state.manuais||[]).slice(-60).reverse().map(x=>x.desc).filter(Boolean))].slice(0,30);
  const dl=n('datalist',{id:'cxDescs'},descs.map(d=>n('option',{value:d})));
  const descIn=n('input',{id:'cxDesc',list:'cxDescs',maxlength:120,placeholder:ent?'Ex.: Salário':'Ex.: Mercado','aria-label':'Descrição',autocomplete:'off'});
  const cats=cfg.cats.filter(c=>ent?c.tipo!=='Despesa':c.tipo==='Despesa').map(c=>c.nome);
  const uso={};for(const i of ITEMS)if(cats.includes(i.cat))uso[i.cat]=(uso[i.cat]||0)+1;
  const ordem=cats.slice().sort((a,b)=>(uso[b]||0)-(uso[a]||0));
  const chipsCat=n('div',{class:'cx-chips',role:'radiogroup','aria-label':'Categoria'});
  const pintaCats=()=>{chipsCat.replaceChildren(...ordem.map(c=>n('button',{type:'button',class:'cx-chip'+(c===catSel?' on':''),role:'radio','aria-checked':String(c===catSel),onclick:()=>{catSel=c;subSel=(subOptions(c)[0])||'';catTocada=true;pintaCats();valida();}},[nomeBonito(c)])));};
  const cartoes=cardKeys(),meios=(ent?['Pix','Transferência','Dinheiro']:['Pix','Cartão de débito','Dinheiro','Boleto']).filter(x=>DEFAULTS.meios.includes(x)).concat(ent?[]:cartoes);
  const chipsMeio=n('div',{class:'cx-chips cx-scroll',role:'radiogroup','aria-label':'Como pagou'});
  const parcSel=n('select',{id:'cxParc','aria-label':'Parcelas',hidden:true});for(let k=1;k<=24;k++)parcSel.append(n('option',{value:String(k),text:k===1?'À vista':k+'x'}));parcSel.onchange=()=>{parc=+parcSel.value;};
  const pintaMeio=()=>{chipsMeio.replaceChildren(...meios.map(x=>n('button',{type:'button',class:'cx-chip'+(x===meio?' on':''),role:'radio','aria-checked':String(x===meio),onclick:()=>{meio=x;parcSel.hidden=!cartoes.includes(x)||ent;pintaMeio();}},[cartoes.includes(x)?cardName(x):x])));};
  const dataIn=n('input',{type:'date',id:'cxData','aria-label':'Data',value:quando});dataIn.onchange=()=>{quando=dataIn.value;pintaDia();};
  const dias=n('div',{class:'cx-chips'});const pintaDia=()=>{const hoje=isoD(new Date()),ontem=isoD(new Date(Date.now()-864e5));dias.replaceChildren(...[['Hoje',hoje],['Ontem',ontem]].map(([t,v])=>n('button',{type:'button',class:'cx-chip'+(quando===v?' on':''),onclick:()=>{quando=v;dataIn.value=v;pintaDia();}},[t])),dataIn);};
  const salvar=n('button',{type:'submit',class:'primary cx-save',disabled:true,text:ent?'Salvar receita':'Salvar gasto'});
  const lerValor=()=>{const t=valorIn.value.replace(/[^\d,.]/g,'');if(!t)return 0;const v=t.includes(',')?parseFloat(t.replace(/\./g,'').replace(',','.')):parseFloat(t);return Number.isFinite(v)?Math.round(v*100)/100:0;};
  const valida=()=>{salvar.disabled=!(lerValor()>0&&descIn.value.trim()&&catSel);};
  descIn.oninput=()=>{if(!catTocada&&!ent&&descIn.value.trim().length>2){const c=categorize(descIn.value.trim(),'',cfg,state.regras);if(c?.cat&&cats.includes(c.cat)){catSel=c.cat;subSel=c.sub||'';pintaCats();}}const anterior=(state.manuais||[]).slice().reverse().find(x=>x.desc===descIn.value.trim());if(anterior&&!lerValor())valorIn.value=String(anterior.val).replace('.',',');valida();};
  valorIn.oninput=valida;
  const form=n('form',{class:'cx-sheet-body'},[
   n('header',{class:'cx-sheet-head'},[n('h2',{id:'cxSheetTitle',text:ent?'Nova receita':'Novo gasto'}),n('button',{type:'button',class:'ghost',id:'cxClose','aria-label':'Fechar',text:'✕',onclick:()=>fechar()})]),
   n('label',{class:'cx-valor'},[n('span',{text:'R$'}),valorIn]),
   n('label',{},['Descrição',descIn]),dl,
   n('div',{class:'cx-field'},[n('span',{class:'cx-flabel',text:'Categoria'}),chipsCat]),
   n('div',{class:'cx-field'},[n('span',{class:'cx-flabel',text:ent?'Como recebeu':'Como pagou'}),chipsMeio,parcSel]),
   n('div',{class:'cx-field'},[n('span',{class:'cx-flabel',text:'Quando'}),dias]),
   salvar,U.button('Mais opções: importar, planilha, transferência',()=>{fechar();finanNavigate('lancamentos');},'cx-link cx-more')]);
  form.onsubmit=e=>{e.preventDefault();const v=lerValor(),desc=descIn.value.trim();if(!(v>0)||!desc||!catSel)return;
   const rec={id:'m:'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),date:quando,desc,tipo,cat:catSel,sub:subSel||'',meio,val:v,parc:ent?1:parc,origem:'manual'};
   if(catTocada&&!ent)try{learnRule(desc,rec.cat,rec.sub);}catch{}
   state.manuais.push(rec);if(state.seed)state.seed=false;save();render();navigator.vibrate?.(15);
   toast(`${ent?'Receita':'Gasto'} salvo: ${esc(desc)}, ${BRL.format(v)}.`,[{label:'Desfazer',run:()=>{state.manuais=state.manuais.filter(x=>x.id!==rec.id);save();render();}}]);fechar();};
  sheet=n('dialog',{id:'cxSheet',class:'cx-sheet','aria-labelledby':'cxSheetTitle'},[form]);
  sheet.addEventListener('click',e=>{if(e.target===sheet)fechar();});sheet.addEventListener('cancel',e=>{e.preventDefault();fechar();});
  document.body.append(sheet);pintaCats();pintaMeio();pintaDia();sheet.showModal();requestAnimationFrame(()=>sheet.classList.add('in'));setTimeout(()=>valorIn.focus(),calmo()?0:180);
 }
 function fechar(){const s=sheet;if(!s)return;sheet=null;s.classList.remove('in');setTimeout(()=>{s.close();s.remove();},calmo()?0:220);}
 // o "+" do menu abre a folha (a tela completa continua em "Mais opções")
 document.addEventListener('click',e=>{const b=e.target.closest('#primaryNav button.add,nav.tabs .tab.add');if(!b||e.defaultPrevented)return;e.preventDefault();e.stopImmediatePropagation();abrir('Saída');},true);

 // ---------- menu lateral do computador mais curto ----------
 const ESCONDER=['contas','assinaturas','compartilhamentos','family','parcelas','previsoes','simuladores','analise','aprendizagem','pesquisa','relatorios','dados','servidor','personalizacao'];
 for(const r of ESCONDER)document.querySelectorAll(`nav.tabs [data-fx-route="${r}"]`).forEach(b=>b.classList.add('cx-hide'));
 document.querySelectorAll('nav.tabs .fx-sidegroup').forEach(g=>{if(![...g.querySelectorAll('button')].some(b=>!b.classList.contains('cx-hide')))g.classList.add('cx-hide');});

 // ---------- entrada suave das telas ----------
 window.addEventListener('finan:route',()=>{if(calmo())return;const v=document.querySelector('.view:not([hidden]),#finanPanel:not([hidden]),#morePanel:not([hidden])');if(!v)return;v.classList.remove('cx-enter');void v.offsetWidth;v.classList.add('cx-enter');});
 window.capiluxHome={paint,abrir};
})();
