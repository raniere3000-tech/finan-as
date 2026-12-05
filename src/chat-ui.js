// Conversa com os Capis no estilo de aplicativo de mensagens: balões com avatar e hora, boas-vindas,
// respostas rápidas, "digitando…", caixa de escrever compacta e respostas locais mais completas.
(function(){
 const U=FinanUI,n=U.node,el=id=>document.getElementById(id);
 const chat=el('assistantDialog'),form=el('assistantForm'),log=el('assistantHistory'),input=el('assistantQuestion');if(!chat||!form||!log||!input)return;
 const valor=v=>BRL.format(Math.round(v*100)/100),mes=m=>(typeof MLONG!=='undefined'?MLONG[((m%12)+12)%12]:'').toLowerCase();
 const quem=()=>state.journey?.characters?.selected==='capibella'?'capibella':'capi';
 const nome=()=>state.journey?.characters?.[quem()]||(quem()==='capi'?'Capi':'Capibella');
 const foto=(e='neutro')=>FinanCharacters.sprite(quem(),e,state.journey?.characters?.spriteStyle||'revised');
 const hora=()=>new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
 const bonito=t=>String(t||'Outros').toLowerCase().replace(/(^|\s)(\S)/g,(m,a,b)=>a+b.toUpperCase()).replace(/\s(E|De|Da|Do)\s/g,s=>s.toLowerCase());
 chat.classList.add('cx-chat');

 // ---------- cabeçalho ----------
 const header=chat.querySelector('header'),h2=header.querySelector('h2');
 const titulo=n('div',{class:'cx-chat-title'},[h2,n('small',{id:'cxChatSub',text:'Responde na hora · seus dados ficam com você'})]);
 const limpar=el('assistantClear'),fechar=el('assistantClose'),av=el('fxChatAvatar');header.replaceChildren(...[av,titulo].filter(Boolean));
 if(limpar){limpar.textContent='Limpar';limpar.classList.add('cx-chat-hbtn');limpar.setAttribute('aria-label','Limpar conversa');}
 if(fechar){fechar.textContent='✕';fechar.classList.add('cx-chat-hbtn','cx-chat-x');}
 header.append(n('div',{class:'cx-chat-actions'},[limpar,fechar].filter(Boolean)));
 el('fxChatThinking')?.remove();

 // ---------- caixa de escrever ----------
 const label=input.closest('label');if(label){for(const t of [...label.childNodes])if(t.nodeType===3)t.remove();label.classList.add('cx-chat-field');}
 input.placeholder='Pergunte ao '+nome()+'…';input.setAttribute('aria-label','Escreva sua pergunta');input.setAttribute('autocomplete','off');input.setAttribute('enterkeyhint','send');
 const enviar=form.querySelector('button:not([type=button])');if(enviar){enviar.classList.add('cx-chat-send');enviar.setAttribute('aria-label','Enviar');enviar.replaceChildren(U.icon('arrow'));}
 const lembrar=el('assistantRemember')?.closest('label');if(lembrar)lembrar.classList.add('cx-chat-remember');
 const sugestoes=el('fxChatSuggestions');
 const opcoes=n('details',{class:'cx-chat-more'},[n('summary',{text:'Atalhos e modo da conversa'})]);
 for(const x of [el('assistantUseAI')?.closest('label'),el('assistantMode'),el('assistantMode')?.nextElementSibling].filter(Boolean))opcoes.append(x);
 const rodape=n('div',{class:'cx-chat-foot'});form.before(rodape);if(sugestoes)rodape.append(sugestoes);rodape.append(form);if(lembrar)form.after(lembrar);rodape.append(opcoes);
 if(sugestoes){sugestoes.classList.add('cx-chips','cx-scroll');for(const b of sugestoes.querySelectorAll('button')){b.classList.add('cx-chip');b.onclick=()=>{input.value=b.textContent;form.requestSubmit();};}
  for(const t of ['Onde posso economizar?','Quanto sobrou este mês?','Posso comprar algo de R$ 500 em 5x?'])if(![...sugestoes.children].some(b=>b.textContent===t))sugestoes.append(n('button',{type:'button',class:'cx-chip',text:t,onclick:()=>{input.value=t;form.requestSubmit();}}));}

 // ---------- balões ----------
 let pergunta=null;
 function balao(node,lado){if(node.dataset.cx)return;node.dataset.cx='1';
  if(lado==='me'){node.classList.add('cx-msg','me');node.dataset.time=hora();return;}
  const img=n('img',{class:'cx-msg-av',src:foto(node.dataset.e||'explicacao'),alt:'',width:36,height:36});img.onerror=()=>{if(!img.dataset.f){img.dataset.f='1';img.src=foto('neutro');}};const linha=n('div',{class:'cx-msgrow','data-cx':'1'},[img]);
  node.replaceWith(linha);node.classList.add('cx-msg','bot');node.dataset.time=hora();linha.append(node);}
 new MutationObserver(lista=>{for(const m of lista)for(const node of m.addedNodes){if(node.nodeType!==1||node.dataset.cx||node.classList.contains('cx-typing'))continue;
   if(pergunta!==null&&node.tagName==='P'&&node.textContent===pergunta){pergunta=null;balao(node,'me');}else balao(node,'bot');}
  log.scrollTop=log.scrollHeight;}).observe(log,{childList:true});
 let digitando=null;
 const mostrarDigitando=()=>{digitando=n('div',{class:'cx-msgrow cx-typing','data-cx':'1',role:'status','aria-label':nome()+' está digitando'},[n('img',{class:'cx-msg-av',src:foto('ideia'),alt:'',width:36,height:36}),n('div',{class:'cx-msg bot cx-dots'},[n('i'),n('i'),n('i')])]);log.append(digitando);log.scrollTop=log.scrollHeight;};
 const esconderDigitando=()=>{digitando?.remove();digitando=null;};
 function boasVindas(){if(log.children.length)return;const b=n('div',{class:'fx-answer','data-e':'saudacao'},[n('p',{},[n('b',{text:'Oi! Eu sou '+(quem()==='capi'?'o ':'a ')+nome()+'.'})]),n('p',{text:'Pergunte sobre seus gastos, o que sobrou, parcelas ou se uma compra cabe no orçamento. Toque numa sugestão aqui embaixo para começar.'})]);log.append(b);}

 // ---------- respostas no modo local (sem servidor) ----------
 const doMes=m=>ITEMS.filter(i=>inM(i,m)),soma=(l,f)=>l.filter(f).reduce((s,i)=>s+(+i.val||0),0);
 function lista(rows){return n('ul',{class:'cx-ans-list'},rows.map(([a,b])=>n('li',{},[n('span',{text:a}),n('b',{text:b})])));}
 function responder(texto){
  const t=texto.toLowerCase(),m=selMonth,cur=doMes(m),ant=doMes(m-1),entrou=soma(cur,i=>!isOut(i)),saiu=soma(cur,isOut),SK=window.FinanAgentSkills,out=[],e={v:'explicacao'};
  const p=(x,cls)=>out.push(n('p',{class:cls||'',text:x}));
  const shared=window.FinanSharing?.conversation(state,RAW_ITEMS,texto,{month:selMonth});
  if(shared){p(shared.message);p('Última importação: '+(shared.lastImport||'não informada'),'cx-ans-meta');return {out,e:'explicacao'};}
  const numero=(t.match(/r?\$?\s*(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?)/)||[])[1];
  if(/posso comprar|cabe no|consigo comprar|comprar/.test(t)&&numero&&SK){const preco=parseFloat(numero.replace(/\./g,'').replace(',','.')),parc=+((t.match(/(\d+)\s*x/)||[])[1]||1);
   const r=SK.affordability(ITEMS,m,{priceCents:Math.round(preco*100),installments:parc});e.v=r.verdict==='cabe'?'aprovacao':r.verdict==='nao-cabe'?'preocupacao':'atencao';
   p(r.verdict==='cabe'?'Cabe! 🎉':r.verdict==='aperta'?'Cabe, mas aperta.':r.verdict==='nao-cabe'?'Agora não cabe.':'Preciso das suas entradas para responder.','cx-ans-title');p(r.message);
   if(r.averageFreeCents!==undefined)out.push(lista([[parc>1?parc+'x de':'À vista',valor(r.installmentCents/100)],['Sua sobra média',valor(r.averageFreeCents/100)],['Depois da compra',valor(r.freeAfterCents/100)]]));return {out,e:e.v};}
  if(/econom|cortar|reduz|guardar mais/.test(t)){
   const pace=SK?.spendingPace(ITEMS,m,new Date()),altas=SK?SK.priceHikes(ITEMS,m,merchant).slice(0,3):[];
   const cats={};for(const i of cur.filter(isOut))cats[i.cat]=(cats[i.cat]||0)+(+i.val||0);const top=Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,3);
   p('Olhei seu mês e encontrei isto:','cx-ans-title');
   if(pace&&pace.status==='acima')p('No ritmo atual você gasta '+valor(pace.projectedCents/100)+' em '+mes(m)+', '+valor(pace.differenceCents/100)+' acima da sua média.');
   for(const h of altas)p(bonito(h.merchant)+' subiu de '+valor(h.previousCents/100)+' para '+valor(h.currentCents/100)+' ('+valor(h.annualImpactCents/100)+' por ano).');
   if(top.length){p('Onde mais saiu dinheiro:');out.push(lista(top.map(([c,v])=>[bonito(c),valor(v)])));}
   if(out.length===1)p('Ainda não tenho histórico suficiente. Com dois ou três meses de lançamentos eu acho assinaturas que subiram e gastos fora da média.');
   p('Dica: em Início → "Onde dá para economizar?" tem o diagnóstico completo.','cx-ans-meta');return {out,e:'economia'};}
  if(/parcel/.test(t)){const parc=cur.filter(i=>isOut(i)&&(i.N||1)>1);
   if(!parc.length){p('Você não tem parcelas neste mês. 👍');return {out,e:'aprovacao'};}
   p('Neste mês você paga '+parc.length+' parcela'+(parc.length>1?'s':'')+', somando '+valor(soma(parc,()=>true))+'.','cx-ans-title');
   const fim=parc.filter(i=>i.mEnd<=m+2).slice(0,4);if(fim.length){p('Terminam em breve:');out.push(lista(fim.map(i=>[i.desc,(i.mEnd===m?'este mês':'em '+mes(i.mEnd))])));}
   return {out,e:'calendario'};}
  if(/maior|onde.*(gast|foi)|categoria|para onde/.test(t)){const cats={};for(const i of cur.filter(isOut))cats[i.cat]=(cats[i.cat]||0)+(+i.val||0);const top=Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,5);
   if(!top.length){p('Ainda não há gastos em '+mes(m)+'.');return {out,e:'pergunta'};}
   p('Para onde foi o dinheiro em '+mes(m)+':','cx-ans-title');out.push(lista(top.map(([c,v])=>[bonito(c),valor(v)+' · '+Math.round(v/saiu*100)+'%'])));return {out,e:'grafico'};}
  if(/receit|entrad|ganhei|recebi|renda/.test(t)){p('Em '+mes(m)+' entraram '+valor(entrou)+'.','cx-ans-title');if(ant.length)p('No mês anterior foram '+valor(soma(ant,i=>!isOut(i)))+'.');return {out,e:'alegria'};}
  if(/sobr|saldo|diferen|como est|resumo|finan/.test(t)){const sob=entrou-saiu;p((sob>=0?'Sobraram ':'Faltaram ')+valor(Math.abs(sob))+' em '+mes(m)+'.','cx-ans-title');out.push(lista([['Entrou',valor(entrou)],['Saiu',valor(saiu)]]));
   const pace=SK?.spendingPace(ITEMS,m,new Date());if(pace?.status==='acima')p('Atenção: o ritmo de gastos está acima da sua média.');else if(pace?.status==='abaixo')p('Você está gastando menos que a sua média. Muito bem!');return {out,e:sob>=0?'alegria':'preocupacao'};}
  if(/gast|despes|saiu|paguei/.test(t)){p('Você gastou '+valor(saiu)+' em '+mes(m)+'.','cx-ans-title');if(ant.length){const a=soma(ant,isOut),d=saiu-a;p(d>0?valor(d)+' a mais que em '+mes(m-1)+'.':valor(-d)+' a menos que em '+mes(m-1)+'.');}return {out,e:'calculadora'};}
  p('Ainda não sei responder isso sem o servidor ligado.','cx-ans-title');p('Experimente perguntar: "quanto gastei?", "onde posso economizar?", "quais parcelas tenho?" ou "posso comprar algo de R$ 300 em 3x?".');return {out,e:'pergunta'};
 }
 const anterior=form.onsubmit;
 form.onsubmit=async ev=>{ev.preventDefault();const texto=input.value.trim();if(!texto)return;
  if(window.finanConnection?.hasSession){pergunta=texto;mostrarDigitando();try{await anterior.call(form,ev);}finally{esconderDigitando();input.value='';}return;}
  log.append(n('p',{text:texto}));balao(log.lastElementChild,'me');input.value='';mostrarDigitando();
  await new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion: reduce)').matches?0:450));esconderDigitando();
  if(typeof build==='function')build();const r=responder(texto);log.append(n('div',{class:'fx-answer','data-e':r.e},r.out));log.scrollTop=log.scrollHeight;};
 // abre com boas-vindas e foco no campo
 new MutationObserver(()=>{if(chat.open){chat.classList.toggle('has-session',!!window.finanConnection?.hasSession);h2.textContent=state.journey?.characters?.selected==='both'||!state.journey?.characters?.selected?(state.journey?.characters?.capi||'Capi')+' e '+(state.journey?.characters?.capibella||'Capibella'):nome();input.placeholder='Pergunte ao '+nome()+'…';boasVindas();}}).observe(chat,{attributes:true,attributeFilter:['open']});
})();
// Campos de mês vazios: mostram "Escolher mês" e viram seletor de mês ao tocar.
(function(){
 const ajustar=i=>{if(i.dataset.cxMonth)return;i.dataset.cxMonth='1';const vazio=()=>{if(!i.value&&document.activeElement!==i){i.type='text';i.placeholder='Escolher mês';i.classList.add('cx-month-empty');}};
  i.addEventListener('focus',()=>{if(i.type==='text'){i.type='month';i.classList.remove('cx-month-empty');try{i.showPicker?.();}catch{}}});i.addEventListener('blur',vazio);vazio();};
 const varrer=()=>document.querySelectorAll('input[type=month]').forEach(i=>{if(!i.value)ajustar(i);});
 new MutationObserver(()=>{clearTimeout(varrer.t);varrer.t=setTimeout(varrer,60);}).observe(document.body,{childList:true,subtree:true});varrer();
})();
