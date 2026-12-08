// Tela "Servidor e conexão" com linguagem simples: situação atual, passo a passo e opções avançadas recolhidas.
(function(){
 const U=FinanUI,n=U.node,el=id=>document.getElementById(id);
 let last={state:'off',message:''};
 const looks={
  connected:['ok','Conectado','Seus dados estão sendo guardados também no servidor do seu celular (Termux).'],
  connecting:['wait','Conectando…','Tentando falar com o servidor. Isso pode levar alguns segundos.'],
  configured:['wait','Endereço salvo','Falta conectar: toque em Conectar servidor ou em Reconectar.'],
  limited:['warn','Muitas tentativas','O servidor pediu uma pausa. Espere um minuto e tente de novo.'],
  offline:['warn','Sem resposta do servidor','Confira se o Termux está aberto, se o túnel está ligado e se há internet.'],
  expired:['warn','Acesso expirado','Por segurança, o acesso deste aparelho venceu. Conecte de novo com a chave inicial ou sua senha.'],
  off:['off','Desconectado','Tudo continua funcionando neste aparelho. O servidor é opcional: serve para guardar cópias, usar o Drive e a inteligência.']
 };
 function stateNow(){if(!navigator.onLine)return 'offline';const known=looks[last.state]?last.state:null;if(window.finanConnection?.hasSession)return known&&known!=='off'&&known!=='configured'?known:'connected';return known&&known!=='connected'?known:'off';}
 function fact(label,value,id){return n('div',{class:'srv-fact'},[n('small',{text:label}),n('strong',{id,text:value})]);}
 function paintStatus(){
  const box=el('srvStatus');if(!box)return;const key=stateNow(),[tone,title,text]=looks[key],c=window.finanConnection||{};
  box.dataset.tone=tone;el('srvTitle').textContent=title;el('srvText').textContent=text;
  el('srvURL').textContent=c.url||el('finanServerURL')?.value||'Nenhum endereço salvo';
  el('srvDevice').textContent=el('finanDeviceName')?.value||'Meu dispositivo';
  el('srvKeep').textContent=c.hasSession?(el('finanRemember')?.checked?'Lembrado: não pede autorização de novo (sai só se ficar 90 dias sem usar ou for desconectado)':'Até 8 horas ou até fechar a aba'):'—';
  el('srvData').textContent=c.hasSession?'Neste aparelho e no servidor':'Só neste aparelho';
 }
 window.addEventListener('finan:connection',e=>{last=e.detail;paintStatus();});
 for(const ev of ['online','offline'])window.addEventListener(ev,paintStatus);

 function relabel(){
  const form=el('finanConnect');if(!form||form.dataset.srv)return;form.dataset.srv='1';
  const label=(input,text,hint)=>{const l=el(input)?.closest('label');if(!l)return;const t=[...l.childNodes].find(x=>x.nodeType===3);if(t)t.textContent=text;if(hint&&!l.querySelector('.srv-hint'))l.append(n('span',{class:'srv-hint',text:hint}));};
  label('finanServerURL','Endereço do túnel','Aparece no Termux depois de "npm run tunnel:start". Começa com https://');
  label('finanDeviceName','Nome deste aparelho','Ajuda a reconhecer o aparelho na lista de acessos. Ex.: Meu celular');
  label('finanKey','Chave inicial','Só na primeira vez. Está no arquivo access.key do Termux. Não fica guardada.');
  label('finanRemember','Lembrar este aparelho (não pedir autorização de novo)');
  const submit=form.querySelector('button:not([type])');if(submit){submit.textContent='Conectar servidor';submit.classList.add('primary','srv-main');}
  const set=(id,text,cls)=>{const x=el(id);if(x){x.textContent=text;if(cls)x.classList.add(cls);}};
  set('finanSaveURL','Só salvar o endereço');set('finanReconnect','Reconectar');set('finanLogout','Desconectar e tirar o acesso deste aparelho','srv-danger');
  const mode=el('profileLoginMode');if(mode){const o=[...mode.options];const names={key:'Primeira vez (dono do servidor, com a chave inicial)',login:'Já tenho usuário e senha',invite:'Recebi um convite'};for(const x of o)if(names[x.value])x.textContent=names[x.value];}
  for(const id of ['finanServerURL','finanDeviceName','finanRemember'])el(id)?.addEventListener('input',paintStatus);
 }

 window.finanServerPage=function(target,move,movePanel){
  relabel();target.classList.add('srv-page');
  const status=n('section',{class:'fx-card srv-status',id:'srvStatus','aria-live':'polite'},[
   n('div',{class:'srv-head'},[n('span',{class:'srv-dot','aria-hidden':'true'}),n('div',{},[n('small',{text:'Situação agora'}),n('h2',{id:'srvTitle',text:'Desconectado'})])]),
   n('p',{id:'srvText'}),
   n('div',{class:'srv-facts'},[fact('Endereço do túnel','—','srvURL'),fact('Este aparelho','—','srvDevice'),fact('Fica conectado','—','srvKeep'),fact('Seus dados estão','—','srvData')])]);

  const compare=U.card('Para que serve o servidor',[n('div',{class:'srv-compare'},[
   n('div',{},[n('h3',{text:'Sem servidor'}),n('ul',{},['Lançar, ver resumo, orçamento e metas','Ler faturas da pasta ou de arquivos','Tudo fica salvo só neste aparelho'].map(t=>n('li',{text:t})))]),
   n('div',{},[n('h3',{text:'Com servidor (Termux)'}),n('ul',{},['Cópia dos dados no seu celular, com backup','Google Drive e relatórios','Inteligência, Capi e Capibella respondendo','Usar no computador e no celular ao mesmo tempo'].map(t=>n('li',{text:t})))])])]);

  const connect=n('section',{class:'fx-card srv-connect'},[n('h2',{text:'Como conectar'}),
   n('ol',{class:'srv-steps'},[
    n('li',{},[n('strong',{text:'Ligue o servidor no Termux. '}),'Abra o Termux no celular, entre na pasta do Capilux e rode ',n('code',{text:'bash scripts/termux.sh start'}),'.']),
    n('li',{},[n('strong',{text:'Ligue o túnel. '}),'Em outra aba do Termux, rode ',n('code',{text:'npm run tunnel:start'}),' e depois ',n('code',{text:'npm run tunnel:status'}),' para ver o endereço.']),
    n('li',{},[n('strong',{text:'Copie o endereço e preencha abaixo. '}),'O endereço muda sempre que o túnel reinicia; quando mudar, cole o novo e toque em Só salvar o endereço.']),
    n('li',{},[n('strong',{text:'Toque em Conectar servidor. '}),'Na primeira vez use a chave inicial; depois, seu usuário e senha.'])])]);
  target.append(status,connect);
  move(el('finanConnect'),connect);move(el('finanStatus'),connect);
  target.append(n('section',{class:'fx-card srv-share'},[n('div',{},[n('h2',{text:'Usar em outro aparelho'}),n('p',{text:'Gere o link do Capilux, já com o endereço do seu servidor, para abrir no celular ou no computador.'})]),U.button('Pegar o link',()=>window.capiluxShareLink?.open(),'primary')]));
  target.append(compare);

  const more=(title,detail,fill)=>{const d=n('details',{class:'fx-card srv-more'},[n('summary',{},[n('strong',{text:title}),n('small',{text:detail})])]);target.append(d);fill(d);return d;};
  more('Aparelhos com acesso','Veja quais aparelhos entram no servidor e tire o acesso de algum.',d=>movePanel('devicesRefresh',d));
  more('Desempenho do servidor','Quantas tarefas ao mesmo tempo e de quanto em quanto tempo ler o Drive. Modo econômico poupa bateria.',d=>{movePanel('runtimeSettings',d);move(el('finanInfo'),d);move(el('completionStatus'),d);});
  more('Leitura de planilhas (avançado)','Para bancos com colunas diferentes: diga em qual coluna estão data, descrição e valor.',d=>movePanel('mappingForm',d));
  target.append(U.card('Dúvidas comuns',[
   ...[['Aparece "Sem resposta do servidor"','O Termux pode ter sido fechado pelo Android, ou o túnel parou. Abra o Termux e rode de novo bash scripts/termux.sh start e npm run tunnel:start e confira o endereço.'],
    ['O endereço mudou','É normal: o túnel gratuito troca de endereço quando reinicia. Cole o novo endereço e toque em Só salvar o endereço, depois em Reconectar.'],
    ['Perdi o celular ou troquei de aparelho','Em outro aparelho conectado, abra Aparelhos com acesso e tire o acesso do aparelho perdido.'],
    ['Meus dados saem do meu celular?','Não. O servidor roda no seu próprio celular. O túnel só cria um caminho seguro até ele; ninguém mais tem a chave.'],
    ['Endereço fixo do aplicativo','https://raniere3000-tech.github.io/finan-as/ (no Termux, a porta local padrão é 8793).']]
    .map(([q,a])=>n('details',{class:'srv-faq'},[n('summary',{text:q}),n('p',{text:a})]))]));
  paintStatus();
 };
})();
