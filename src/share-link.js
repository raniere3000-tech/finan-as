// "Usar em outro aparelho": link do app para copiar/enviar, link que já leva o endereço do servidor
// (nunca senha, chave ou dados) e como instalar como aplicativo. Também recebe ?servidor= ao abrir.
(function(){
 const U=FinanUI,n=U.node,el=id=>document.getElementById(id),PUBLIC='https://raniere3000-tech.github.io/finan-as/';
 const appURL=()=>location.protocol==='https:'?location.origin+location.pathname.replace(/index\.html$/,''):PUBLIC;
 const serverURL=()=>window.finanConnection?.url||'';
 const linkWithServer=()=>appURL()+'?servidor='+encodeURIComponent(serverURL());
 async function copy(text,btn){try{await navigator.clipboard.writeText(text);}catch{const t=n('textarea',{readonly:true});t.value=text;document.body.append(t);t.select();try{document.execCommand('copy');}catch{}t.remove();}const old=btn.textContent;btn.textContent='Link copiado ✓';setTimeout(()=>{btn.textContent=old;},1800);}
 function linkRow(id,value,title,text){
  const input=n('input',{id,readonly:true,'aria-label':title,value});input.value=value;input.onclick=()=>input.select();
  const actions=n('div',{class:'sl-actions'});const c=n('button',{type:'button',class:'primary',text:'Copiar link'});c.onclick=()=>copy(value,c);actions.append(c);
  if(navigator.share)actions.append(U.button('Enviar (WhatsApp, e-mail…)',()=>navigator.share({title:'Capilux',text,url:value}).catch(()=>{})));
  return n('div',{class:'sl-link'},[input,actions]);
 }
 function open(){
  el('slDialog')?.remove();const has=!!serverURL(),connected=!!window.finanConnection?.hasSession;
  const d=n('dialog',{id:'slDialog','aria-labelledby':'slTitle'});
  const body=n('div',{class:'sl-body'},[
   n('header',{class:'sl-head'},[n('h2',{id:'slTitle',text:'Usar em outro aparelho'}),n('button',{type:'button',class:'ghost',id:'slClose','aria-label':'Fechar',text:'✕',onclick:()=>d.close()})]),
   n('section',{},[n('h3',{text:'1. Abra o Capilux no outro aparelho'}),n('p',{text:'Este é o endereço do aplicativo. Envie para o outro celular ou computador e abra no navegador (Chrome, Edge ou Safari).'}),linkRow('slApp',appURL(),'Link do Capilux','Capilux: minhas finanças')]),
   n('section',{},has?[n('h3',{text:'2. Veja os mesmos dados'}),n('p',{text:connected?'Use este link para o outro aparelho já abrir com o endereço do seu servidor. O link não leva senha, chave nem dados.':'Seu endereço de servidor está salvo. Este link leva só o endereço; no outro aparelho você ainda entra com usuário e senha.'}),linkRow('slServer',linkWithServer(),'Link com o endereço do servidor','Capilux com o endereço do meu servidor'),n('p',{class:'sl-note',text:'No outro aparelho: Mais → Servidor e conexão → "Já tenho usuário e senha". Para outra pessoa, crie um convite em Pessoas e privacidade. O túnel gratuito muda de endereço quando reinicia; aí gere o link de novo.'})]
    :[n('h3',{text:'2. Quer ver os mesmos dados?'}),n('p',{text:'Sem servidor, cada aparelho guarda os próprios dados. Para ver tudo igual no celular e no computador, ligue o servidor no seu celular (Termux) e conecte os dois aparelhos.'}),U.button('Ver como ligar o servidor',()=>{d.close();finanNavigate('servidor');})]),
   n('section',{},[n('h3',{text:'3. Instale como aplicativo (opcional)'}),n('ul',{class:'sl-install'},[
    n('li',{},[n('strong',{text:'Android (Chrome): '}),'toque em ⋮ e depois em "Instalar app" ou "Adicionar à tela inicial".']),
    n('li',{},[n('strong',{text:'iPhone (Safari): '}),'toque em Compartilhar e depois em "Adicionar à Tela de Início".']),
    n('li',{},[n('strong',{text:'Computador (Chrome ou Edge): '}),'clique no ícone de instalar no fim da barra de endereço.'])])])
  ]);
  d.append(body);d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();
 }
 // Recebe o endereço do servidor pelo link (?servidor=https://...). Só o endereço; a entrada continua exigindo autenticação.
 function receive(){
  const params=new URLSearchParams(location.search),value=params.get('servidor');if(!value)return;
  params.delete('servidor');history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);
  const c=window.finanConnection;if(!c)return;
  // Espera a credencial lembrada carregar: um aparelho já conectado não troca de servidor por causa de um link.
  Promise.resolve(c.ready).catch(()=>{}).then(()=>{
   let alvo;try{alvo=new URL(value).origin;}catch{alvo='';}
   if(c.hasSession&&c.url&&c.url!==alvo){window.showBanner?.('Este aparelho já está conectado a outro servidor. O endereço recebido pelo link não foi usado.','info');return;}
   return c.setURL(value).then(()=>{const i=el('finanServerURL');if(i)i.value=c.url;window.showBanner?.('Recebemos o endereço do seu servidor. Para ver seus dados, abra <b>Mais → Servidor e conexão</b> e entre com seu usuário e senha.','info');})
    // Mensagem fixa: o texto do erro pode conter o endereço recebido e nunca vai para innerHTML.
    .catch(()=>window.showBanner?.('O endereço do servidor que veio no link não é válido. Peça um link novo ou cole o endereço em Mais → Servidor e conexão.','info'));
  });
 }
 setTimeout(receive,0);
 window.capiluxShareLink={open,appURL};
})();
