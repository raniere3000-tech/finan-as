// Tutoriais guiados: destacam o botão de verdade na tela e explicam como usar cada ferramenta.
// Abrem pela introdução, por Mais → Aprender a usar e pelo botão "Como usar esta tela" de cada página.
(function(){
 const U=FinanUI,n=U.node,el=id=>document.getElementById(id);
 const nm=id=>state.journey?.characters?.[id]||(id==='capi'?'Capi':'Capibella');
 const guide=()=>{const s=state.journey?.characters?.selected;return s==='capibella'?'capibella':'capi';};
 const sprite=e=>FinanCharacters.sprite(guide(),e,state.journey?.characters?.spriteStyle||'revised');
 const T={
  geral:{title:'Primeiros passos',detail:'Um passeio pelos botões principais.',icon:'home',steps:[
   {route:'resumo',sel:['.mnav'],title:'Escolha o mês',text:'Toque nas setas para ver outro mês. Compras no cartão contam no mês em que a fatura vence.',e:'calendario'},
   {route:'resumo',sel:['#cxHome .cx-hero','#cxHome .cx-empty'],title:'Quanto sobrou no mês',text:'O número grande é o que sobrou. A barra mostra quanto do que entrou você já gastou, e o selo compara com o mês anterior.',e:'grafico'},
   {route:'resumo',sel:['#cxHome .cx-shorts'],title:'Atalhos',text:'Anote um gasto ou uma receita, traga a fatura do cartão ou veja suas metas com um toque.',e:'explicacao'},
   {route:'resumo',sel:['#cxHome .cx-where','#cxHome .cx-empty'],title:'Para onde foi o dinheiro',text:'A rosca mostra suas maiores categorias de gasto no mês. Em "Ver análise completa" ficam os gráficos detalhados.',e:'investigacao'},
   {sel:['#primaryNav button.add','nav.tabs .tab.add'],title:'+ Lançar',text:'O botão que você mais vai usar: abre uma folha para anotar um gasto em segundos. Em "Mais opções" você importa faturas e extratos.',e:'anotando'},
   {sel:['#primaryNav [data-route=cartoes]','nav.tabs [data-fx-route=financas]'],title:'Finanças',text:'Cartões e faturas, orçamento, investimentos, metas, assinaturas e parcelas futuras ficam aqui.',e:'calculadora'},
   {sel:['#primaryNav [data-route=inteligencia]','nav.tabs [data-fx-route=inteligencia]'],title:'Inteligência',text:'Análises automáticas, previsões e simuladores para decidir com calma.',e:'ideia'},
   {sel:['#finanAssistant'],title:()=>'Converse com '+nm(guide()),text:'Toque aqui sempre que tiver uma dúvida. A gente explica e sugere o que fazer.',e:'saudacao'},
   {sel:['#bEye'],title:'Esconder os valores',text:'Toque no olhinho para esconder os valores quando alguém estiver por perto. Toque de novo para mostrar.',e:'investigacao'},
   {sel:['#bDir'],title:'Trazer suas faturas',text:'Escolha os arquivos das faturas (PDF, Excel ou CSV). No computador dá para conectar a pasta inteira, e o app lê sozinho.',e:'economia'},
   {sel:['#primaryNav [data-route=mais]','nav.tabs [data-fx-route=mais]'],title:'Mais',text:'Aparência, servidor, segurança e todos os tutoriais de novo, em "Aprender a usar".',e:'aprovacao'}]},
  lancar:{title:'Anotar gastos e receitas',detail:'Três jeitos de lançar, do mais rápido ao mais completo.',icon:'add',steps:[
   {route:'lancamentos',sel:['#fxQuickActions'],title:'Escolha o que registrar',text:'Despesa, receita, investimento ou transferência entre suas contas. Toque no cartão e preencha o valor.',e:'anotando'},
   {route:'lancamentos',sel:['#freeEntryForm'],title:'O jeito mais rápido',text:'Escreva como fala, por exemplo "Mercado R$ 85,90". Toque em Ver prévia, confira e confirme.',e:'ideia'},
   {route:'lancamentos',sel:['#v-lancamentos .panel:has(.sheet)','#v-lancamentos .sheet'],title:'Planilha do mês',text:'Escreva na linha verde como numa planilha. Ao sair da linha, ela vira um lançamento. Toque em qualquer célula para corrigir.',e:'calculadora'},
   {route:'lancamentos',sel:['#lAjudaBox'],title:'Ajuda enquanto preenche',text:'Se você já lançou algo parecido, o app completa a categoria e o meio de pagamento e sugere o valor.',e:'aprovacao'}]},
  cartoes:{title:'Cartões e faturas',detail:'Traga a fatura e confira as compras.',icon:'card',steps:[
   {sel:['#bDir'],title:'1. Traga a fatura',text:'Toque aqui e escolha o arquivo da fatura (PDF, Excel ou CSV) que o banco envia.',e:'economia'},
   {route:'cartoes',sel:['#fxBankCards'],title:'2. Seus cartões',text:'Cada cartão aparece aqui com o total da fatura. Toque em Ver fatura para ver as compras.',e:'explicacao'},
   {route:'cartoes',sel:['#v-cartoes .tiles'],title:'3. Totais do cartão',text:'Quanto já foi gasto no mês e quanto já está comprometido com parcelas.',e:'grafico'},
   {route:'cartoes',sel:['#v-cartoes .sheet','#v-cartoes > .panel'],title:'4. Confira as compras',text:'Toque na categoria de uma compra para trocar. O app aprende e faz igual nas próximas compras da mesma loja.',e:'investigacao'}]},
  orcamento:{title:'Orçamento',detail:'O método 50/30/20 e limites por categoria.',icon:'chart',steps:[
   {route:'orcamento',sel:['#fxBudget'],title:'O método 50/30/20',text:'50% da renda para necessidades, 30% para desejos e 20% para guardar ou pagar dívidas. Veja como está o seu mês.',e:'calculadora'},
   {route:'orcamento',sel:['#v-orcamento > .panel'],title:'Limites por categoria',text:'Defina quanto quer gastar em cada categoria. A barra fica amarela perto do limite e vermelha quando passa. "Sugerir limites" usa a média dos últimos meses.',e:'atencao'}]},
  invest:{title:'Investimentos e metas',detail:'Acompanhe o que você guarda e seus objetivos.',icon:'target',steps:[
   {route:'invest',sel:['#rInv'],title:'Quanto você tem guardado',text:'O total investido, quanto mudou no mês e o rendimento estimado.',e:'economia'},
   {route:'invest',sel:['#fxInvestmentCards'],title:'Seus investimentos',text:'Cada investimento com valor e tipo. Informe o valor atual uma vez por mês; se esquecer, o app repete o último.',e:'anotando'},
   {route:'invest',sel:['#ivMetasP'],title:'Metas',text:'Diga quanto quer juntar e até quando. O app mostra quanto falta e quanto guardar por mês.',e:'comemoracao'}]},
  capis:{title:()=>'Conversar com '+nm(guide()),detail:'Tire dúvidas e peça análises.',icon:'heart',steps:[
   {sel:['#finanAssistant'],title:'Abra a conversa',text:'Toque aqui em qualquer tela. Pergunte, por exemplo, "onde posso economizar este mês?".',e:'saudacao'},
   {route:'orcamento',sel:['.capi-context'],title:'Dicas em cada tela',text:'Em várias telas aparece um recado nosso explicando o que dá para fazer ali. Toque em Conversar para continuar.',e:'explicacao'}]},
  privacidade:{title:'Privacidade e segurança',detail:'Esconder valores, PIN e cópias.',icon:'shield',steps:[
   {sel:['#bEye'],title:'Esconder os valores',text:'O olhinho esconde todos os valores da tela num toque.',e:'investigacao'},
   {sel:['#bNuvem'],title:'Cópia dos seus dados',text:'Mostra se seus dados estão salvos. Tudo fica no aparelho ou na sua pasta; nada vai para servidores de terceiros.',e:'aprovacao'},
   {route:'mais',sel:['#morePanel .more-grid'],title:'PIN e servidor',text:'Em Dados e cadastros você coloca um PIN para abrir o app. Em Servidor e conexão você guarda uma cópia no seu celular.',e:'explicacao'}]}
 };
 const ORDER=['geral','lancar','cartoes','orcamento','invest','capis','privacidade'];
 const ROUTE_TUTORIAL={resumo:'geral',lancamentos:'lancar',cartoes:'cartoes',orcamento:'orcamento',invest:'invest',metas:'invest'};
 const val=v=>typeof v==='function'?v():v;
 let cur=null,i=0,layer,spot,card,target=null,seq=0;
 function visible(e){if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]');}
 function find(sels){for(const s of sels||[]){const e=document.querySelector(s);if(visible(e))return e;}return null;}
 function build(){if(layer)return;layer=n('div',{id:'ttLayer',role:'dialog','aria-modal':'true','aria-labelledby':'ttTitle'});spot=n('div',{class:'tt-spot'});card=n('div',{class:'tt-card',tabindex:'-1'});layer.append(spot,card);document.body.append(layer);window.addEventListener('resize',place);window.addEventListener('scroll',place,true);}
 function close(){if(!layer)return;layer.remove();layer=null;cur=null;window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);document.body.classList.remove('tt-on');}
 function place(){if(!layer)return;const vw=innerWidth,vh=innerHeight,w=Math.min(380,vw-24);card.style.width=w+'px';
  if(!target||!visible(target)){spot.style.opacity='0';card.style.left=(vw-w)/2+'px';card.style.top=Math.max(12,(vh-card.offsetHeight)/2)+'px';return;}
  const r=target.getBoundingClientRect(),pad=6;spot.style.opacity='1';Object.assign(spot.style,{left:r.left-pad+'px',top:r.top-pad+'px',width:r.width+pad*2+'px',height:r.height+pad*2+'px'});
  const h=card.offsetHeight,below=vh-r.bottom-16,above=r.top-16;let top=below>=h?r.bottom+14:above>=h?r.top-h-14:Math.max(12,vh-h-12);
  card.style.top=Math.min(Math.max(12,top),vh-h-12)+'px';card.style.left=Math.min(Math.max(12,r.left+r.width/2-w/2),vw-w-12)+'px';}
 async function show(k){const t=T[cur],s=t.steps[k],tok=++seq,id=cur;i=k;const velho=()=>tok!==seq||cur!==id||!layer;
  if(s.route&&location.hash.slice(1)!==s.route){finanNavigate(s.route);await new Promise(r=>setTimeout(r,320));}
  if(velho())return;target=find(s.sel);if(target){target.scrollIntoView({block:'center',behavior:'instant'});await new Promise(r=>setTimeout(r,60));if(velho())return;}
  const last=k===t.steps.length-1;
  card.replaceChildren(n('div',{class:'tt-head'},[n('img',{src:sprite(s.e||'explicacao'),alt:nm(guide()),width:64,height:64}),n('div',{},[n('small',{text:val(t.title)+' · '+(k+1)+' de '+t.steps.length}),n('h2',{id:'ttTitle',text:val(s.title)})])]),
   n('p',{class:'tt-text',text:s.text}),
   n('div',{class:'tt-bar'},[n('i',{style:'width:'+Math.round((k+1)/t.steps.length*100)+'%'})]),
   n('div',{class:'tt-nav'},[U.button('Sair',close,'ghost tt-exit'),n('span',{class:'tt-sp'}),k?U.button('Voltar',()=>show(k-1),'tt-back'):null,U.button(last?'Concluir':'Próximo',()=>last?done():show(k+1),'primary tt-next')]));
  place();card.focus({preventScroll:true});}
 function done(){const t=cur;close();try{const d=JSON.parse(localStorage.getItem('capilux-tutoriais')||'{}');d[t]=1;localStorage.setItem('capilux-tutoriais',JSON.stringify(d));}catch{}menu(t);}
 function start(id){if(!T[id])return;window.closeCoverNow?.();build();document.body.classList.add('tt-on');cur=id;show(0);}
 function feitos(){try{return JSON.parse(localStorage.getItem('capilux-tutoriais')||'{}');}catch{return {};}}
 function menu(justDone){build();document.body.classList.add('tt-on');cur=null;target=null;const f=feitos();
  card.replaceChildren(n('div',{class:'tt-head'},[n('img',{src:sprite(justDone?'comemoracao':'explicacao'),alt:nm(guide()),width:64,height:64}),n('div',{},[n('small',{text:justDone?'Tutorial concluído':'Aprender a usar'}),n('h2',{id:'ttTitle',text:justDone?'Muito bem! Quer aprender outra ferramenta?':'O que você quer aprender?'})])]),
   n('div',{class:'tt-menu'},ORDER.map(id=>n('button',{type:'button',class:'tt-item'+(f[id]?' done':''),onclick:()=>start(id)},[U.icon(T[id].icon),n('span',{},[n('strong',{text:val(T[id].title)}),n('small',{text:(f[id]?'Feito · ':'')+T[id].steps.length+' passos · '+T[id].detail})])]))),
   n('div',{class:'tt-nav'},[n('span',{class:'tt-sp'}),U.button(justDone?'Terminar':'Fechar',close,'primary tt-next')]));
  place();card.focus({preventScroll:true});}
 document.addEventListener('keydown',e=>{if(!layer)return;if(e.key==='Escape')close();else if(cur&&e.key==='ArrowRight'&&i<T[cur].steps.length-1)show(i+1);else if(cur&&e.key==='ArrowLeft'&&i>0)show(i-1);});
 // Botão "Como usar esta tela" no topo das páginas que têm tutorial.
 function helpButtons(){for(const [route,id] of Object.entries(ROUTE_TUTORIAL)){const head=el('v-'+route)?.querySelector('.fx-pagehead');if(head&&!head.querySelector('.tt-help'))head.append(n('button',{type:'button',class:'tt-help',onclick:()=>start(id)},[n('span',{'aria-hidden':'true',text:'?'}),'Como usar esta tela']));}}
 helpButtons();for(const ev of ['hashchange','finan:route'])window.addEventListener(ev,()=>setTimeout(helpButtons,50));
 window.capiluxTutorial={start,menu,list:()=>ORDER.slice()};
})();
