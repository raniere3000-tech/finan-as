// Introdução da primeira visita: para quem é (sozinho, casal, família), sexo para escolher os Capis,
// saudação dos personagens escolhidos e convite para as perguntas da jornada. Curta e pulável.
(function(){
 const U=FinanUI,n=U.node,el=id=>document.getElementById(id),KEY='capilux-intro-vista',SEXO='capilux-sexo';
 const get=k=>{try{return localStorage.getItem(k);}catch{return null;}},put=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};
 const seen=()=>get(KEY)==='1',mark=()=>put(KEY,'1');
 const nm=id=>state.journey?.characters?.[id]||(id==='capi'?'Capi':'Capibella');
 const sprite=(id,e)=>FinanCharacters.sprite(id,e,state.journey?.characters?.spriteStyle||'revised');
 const cover=el('cover'),glass=cover?.querySelector('.glass');if(!glass)return;
 const box=n('section',{id:'cvIntro','aria-roledescription':'introdução','aria-live':'polite'});glass.insertBefore(box,el('cvConnect'));
 let step=0,mode=state.journey?.mode||null,sexo=get(SEXO);
 const MODES=[['individual','Só eu','Organizo minhas finanças sozinho ou sozinha.','person'],['couple','Nós dois','Somos um casal e dividimos as contas.','couple'],['family','Nossa família','Cuidamos das finanças da casa e dos filhos.','people']];
 const SEXOS=[['m','Homem'],['f','Mulher'],['x','Prefiro não dizer']];
 // Quem aparece: sozinho → o Capi do mesmo sexo (ou os dois); casal e família → os dois, quem fala primeiro é o do seu sexo.
 function cast(){if(mode==='individual')return sexo==='m'?['capi']:sexo==='f'?['capibella']:['capi','capibella'];return sexo==='f'?['capibella','capi']:['capi','capibella'];}
 const selected=()=>{const c=cast();return c.length===1?c[0]:'both';};
 const pic=(id,e,size=120)=>n('img',{src:sprite(id,e),alt:nm(id),width:size,height:size,decoding:'async'});
 function hello(){const c=cast();if(c.length===1){const id=c[0];return (id==='capi'?'Oi! Eu sou o ':'Oi! Eu sou a ')+nm(id)+' e vou acompanhar você.';}return mode==='individual'?`Oi! Nós somos ${nm('capi')} e ${nm('capibella')} e vamos acompanhar você.`:mode==='couple'?`Oi! Nós somos ${nm('capi')} e ${nm('capibella')}, um casal como vocês. Vamos organizar tudo juntos.`:`Oi! Nós somos ${nm('capi')} e ${nm('capibella')} e vamos ajudar a família inteira.`;}
 const steps=[
  ()=>({title:'Para quem é o Capilux?',text:'Assim a gente mostra os personagens certos para você.',options:MODES.map(([id,t,d,ico])=>({id,t,d,on:mode===id,art:id==='individual'?[U.icon(ico)]:[pic('capi','saudacao',52),pic('capibella','saudacao',52)].concat(id==='family'?[U.icon('people')]:[]),run:()=>{mode=id;go(1);}}))}),
  ()=>({title:'Você é…',text:mode==='individual'?'Quem vai acompanhar você depende da sua resposta.':'Os dois personagens aparecem; quem fala primeiro com você depende da sua resposta.',options:SEXOS.map(([id,t])=>({id,t,on:sexo===id,art:[pic(id==='f'?'capibella':'capi',id==='x'?'neutro':'alegria',44)].concat(id==='x'?[pic('capibella','neutro',44)]:[]),run:()=>{sexo=id;put(SEXO,id);go(2);}}))}),
  ()=>({who:cast().map((id,i)=>[id,i?'alegria':'saudacao']),title:hello(),text:'Seus dados ficam guardados neste aparelho. Nada vai para a internet, a não ser que você ligue o seu próprio servidor.',next:true}),
  ()=>({who:cast().map(id=>[id,'pergunta']),title:'Vamos nos conhecer?',text:'São perguntas rápidas sobre você, sua renda e seus objetivos. Dá para pular qualquer uma e mudar depois.',final:true})
 ];
 const later=[['grid','Ver o tutorial: como usar cada ferramenta',()=>apply(false).then(()=>window.capiluxTutorial?.start('geral'))],['add','Anotar um gasto agora',()=>apply(false).then(()=>finanNavigate('lancamentos'))],['file','Trazer minhas faturas',()=>{const c=el('cvConn');apply(false);c?.click();}],['home','Responder depois e só olhar',()=>apply(false)]];
 function go(i){step=i;paint();el('ciTitle')?.focus({preventScroll:true});}
 function paint(){
  const s=steps[step]();box.replaceChildren();
  if(s.who)box.append(n('div',{class:'ci-actors'},s.who.map(([id,e])=>pic(id,e,s.who.length>1?118:140))));
  box.append(n('h2',{id:'ciTitle',tabindex:'-1',text:s.title}));if(s.text)box.append(n('p',{class:'ci-text',text:s.text}));
  if(s.options)box.append(n('div',{class:'ci-choices',role:'group','aria-label':s.title},s.options.map(o=>n('button',{type:'button',class:'ci-choice'+(o.on?' on':''),'aria-pressed':String(!!o.on),'data-value':o.id,onclick:o.run},[n('span',{class:'ci-art'},o.art),n('span',{},[n('strong',{text:o.t}),o.d?n('small',{text:o.d}):null])]))));
  if(s.final){box.append(n('button',{type:'button',class:'primary ci-main',id:'ciAsk',text:'Responder as perguntas',onclick:()=>apply(true)}),n('div',{class:'ci-later'},[n('small',{text:'Ou, se preferir:'}),...later.map(([ico,t,run])=>n('button',{type:'button',class:'ci-choice ci-small',onclick:run},[U.icon(ico),n('span',{},[n('strong',{text:t})])]))]));}
  const dots=n('div',{class:'ci-dots','aria-label':'Passo '+(step+1)+' de '+steps.length});steps.forEach((_,i)=>dots.append(n('i',{class:i===step?'on':''})));
  box.append(n('div',{class:'ci-nav'},[step?U.button('Voltar',()=>go(step-1),'ghost ci-back'):n('span'),dots,s.next?U.button('Próximo',()=>go(step+1),'primary ci-next'):n('span')]));
 }
 async function apply(ask){
  mark();cover.classList.remove('intro');closeCover();window.updateCover?.();
  if(!mode)return;try{await window.finanJourneyUI?.begin(mode,{selected:selected(),ask});}catch(e){console.warn(e);}
 }
 function open(){step=0;mode=state.journey?.mode||mode;sexo=get(SEXO);cover.classList.add('intro');cover.classList.remove('out');cover.hidden=false;paint();updateCover();el('ciTitle')?.focus({preventScroll:true});}
 el('cvSkip')?.addEventListener('click',mark);el('cvGo')?.addEventListener('click',mark);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cover.classList.contains('intro')){mark();cover.classList.remove('intro');closeCover();}});
 window.capiluxIntro={open,seen};
 if(!seen()&&!cover.hidden){mode=null;cover.classList.add('intro');paint();updateCover();}
})();
