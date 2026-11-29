// Introdução curta e pulável (primeira visita). Uma ideia por tela, com os Capis, e no fim a escolha de como começar.
(function(){
 const U=FinanUI,n=U.node,el=id=>document.getElementById(id),KEY='capilux-intro-vista';
 const seen=()=>{try{return localStorage.getItem(KEY)==='1';}catch{return true;}};
 const mark=()=>{try{localStorage.setItem(KEY,'1');}catch{}};
 const nm=id=>state.journey?.characters?.[id]||(id==='capi'?'Capi':'Capibella');
 const sprite=(id,e)=>FinanCharacters.sprite(id,e,state.journey?.characters?.spriteStyle||'revised');
 const cover=el('cover'),glass=cover?.querySelector('.glass');if(!glass)return;
 const box=n('section',{id:'cvIntro','aria-roledescription':'introdução','aria-live':'polite'});glass.insertBefore(box,el('cvConnect'));
 let step=0;
 const slides=[
  ()=>({who:[['capi','saudacao'],['capibella','alegria']],title:'Suas finanças, sem complicação',text:`Oi! Nós somos ${nm('capi')} e ${nm('capibella')}. O Capilux mostra para onde vai o seu dinheiro, quanto sobra no mês e onde dá para economizar.`}),
  ()=>({who:[['capibella','explicacao']],title:'Seus dados ficam com você',text:'Tudo fica guardado neste aparelho. Nada vai para a internet, a não ser que você ligue o seu próprio servidor. Dá até para pôr um PIN.'}),
  ()=>({who:[['capi','grafico']],title:'Como funciona',list:[['Anote','gastos e receitas no botão + Lançar.'],['Traga','as faturas do cartão (PDF, Excel ou CSV), se quiser.'],['Veja','no Início o resumo do mês e o método 50/30/20.']]}),
  ()=>({who:[['capi','ideia'],['capibella','ideia']],title:'Como você quer começar?',choices:true})
 ];
 const choices=[
  ['add','Anotar um gasto agora','Leva menos de um minuto.',()=>{finish();finanNavigate('lancamentos');}],
  ['file','Trazer minhas faturas','PDF, Excel ou CSV do cartão.',()=>{finish();el('cvConn')?.click();}],
  ['heart','Conhecer os Capis','Algumas perguntas para montar seu plano.',()=>{finish();el('journeyStart')?.click();}],
  ['home','Só dar uma olhada','Você pode voltar aqui em Mais.',()=>finish()]
 ];
 function paint(){
  const s=slides[step](),last=step===slides.length-1;box.replaceChildren();
  const actors=n('div',{class:'ci-actors'});for(const [id,e] of s.who)actors.append(n('img',{src:sprite(id,e),alt:nm(id),width:132,height:132,decoding:'async'}));
  const title=n('h2',{id:'ciTitle',tabindex:'-1',text:s.title});box.append(actors,title);
  if(s.text)box.append(n('p',{class:'ci-text',text:s.text}));
  if(s.list)box.append(n('ul',{class:'ci-list'},s.list.map(([b,t])=>n('li',{},[n('strong',{text:b+' '}),t]))));
  if(s.choices)box.append(n('div',{class:'ci-choices'},choices.map(([ico,t,d,run])=>n('button',{type:'button',class:'ci-choice',onclick:run},[U.icon(ico),n('span',{},[n('strong',{text:t}),n('small',{text:d})])]))));
  const dots=n('div',{class:'ci-dots','aria-label':'Tela '+(step+1)+' de '+slides.length});slides.forEach((_,i)=>dots.append(n('i',{class:i===step?'on':''})));
  const nav=n('div',{class:'ci-nav'},[step?U.button('Voltar',()=>{step--;paint();focus();},'ghost ci-back'):n('span'),dots,last?n('span'):U.button('Próximo',()=>{step++;paint();focus();},'primary ci-next')]);
  box.append(nav);
 }
 function focus(){el('ciTitle')?.focus({preventScroll:true});}
 function finish(){mark();cover.classList.remove('intro');closeCover();window.updateCover?.();}
 function open(){step=0;cover.classList.add('intro');cover.classList.remove('out');cover.hidden=false;paint();updateCover();focus();}
 el('cvSkip')?.addEventListener('click',mark);el('cvGo')?.addEventListener('click',mark);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cover.classList.contains('intro'))mark();});
 window.capiluxIntro={open,seen};
 if(!seen()&&!cover.hidden){cover.classList.add('intro');paint();updateCover();}
})();
