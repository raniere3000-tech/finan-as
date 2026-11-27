(function(){
  const main=document.querySelector("main");
  main.insertAdjacentHTML("beforeend",'<section id="finanPanel" class="panel" hidden><header><h2>Inteligência</h2><button id="finanClose">Voltar</button></header><p id="finanStatus" role="status">Servidor desconectado. As funções locais continuam disponíveis.</p><form id="finanConnect" class="form"><label>Chave de acesso local<input id="finanKey" type="password" autocomplete="off"></label><button>Conectar servidor</button></form><div id="finanTools" hidden><div class="row"><button id="finanUpload">Salvar cópia no servidor</button><button id="finanDownload">Carregar cópia do servidor</button><button id="finanRefresh">Atualizar</button><button id="finanBackup">Backup criptografado</button></div><p id="finanInfo"></p><div id="finanAgents"></div><h3>Relatórios do mês</h3><div class="row"><button data-report="html">HTML / PDF por impressão</button><button data-report="csv">CSV</button><button data-report="xlsx">Excel</button></div><h3>Aprendizagem</h3><p>Preferências confirmadas e memórias em revisão. A exclusão bloqueia a reaprendizagem da mesma chave. Backups antigos conservam versões anteriores.</p><div class="row"><button id="learningPause">Pausar / ativar</button><button id="learningAdd">Registrar preferência</button><button id="learningDaily">Consolidar agora</button></div><div id="learningList"></div><h3>Resultados</h3><pre id="finanResults" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre></div></section>');
  const bar=document.querySelector(".tabs") || document.querySelector("nav");
  const open=document.createElement("button");open.textContent="Inteligência";open.type="button";open.id="finanOpen";document.querySelector(".monthbar").append(open);
  open.style.flexShrink="0";
  const assistant=document.createElement("button");assistant.type="button";assistant.id="finanAssistant";assistant.textContent="Assistente";
  const avatar=document.createElement("img");avatar.src="__CAPI_AVATAR__";avatar.width=38;avatar.height=31;avatar.alt="";avatar.style.imageRendering="pixelated";avatar.hidden=localStorage.getItem("finan-hide-capi")==="1";assistant.prepend(avatar);assistant.style.cssText="position:fixed;right:12px;bottom:90px;z-index:45";
  document.body.append(assistant);
  const cover=document.getElementById("cvConnect");
  if(cover)cover.insertAdjacentHTML("afterbegin",'<img src="__CAPI__" width="116" height="158" alt="Capi dá as boas-vindas" style="image-rendering:pixelated"><button type="button" id="hideCapi" class="ghost">Ocultar Capi</button>');
  const hide=localStorage.getItem("finan-hide-capi")==="1";
  if(cover){cover.querySelector("img").hidden=hide;document.getElementById("hideCapi").onclick=()=>{const image=cover.querySelector("img");image.hidden=!image.hidden;localStorage.setItem("finan-hide-capi",image.hidden?"1":"0");};}
  let key="",rev=null;
  const el=id=>document.getElementById(id);
  async function api(url,data){
    if(!window.FINAN_SERVER)throw Error("Abra a interface pelo servidor local para usar esta função.");
    const r=await fetch("/api/"+url,{method:data?"POST":"GET",headers:{Authorization:"Bearer "+key,...(data?{"Content-Type":"application/json"}:{})},body:data?JSON.stringify(data):undefined,cache:"no-store"});
    const value=await r.json();if(!r.ok)throw Error(value.error);return value;
  }
  async function refresh(){
    try{
      const value=await api("status");rev=value.rev;
      el("finanStatus").textContent="Servidor conectado · última importação "+(value.lastImport||"ausente");
      el("finanTools").hidden=false;
      el("finanInfo").textContent="Fila com "+value.concurrency+" tarefa simultânea · RAM "+Math.round(value.memory/1048576)+" MB · Drive "+(value.drive.provider||"sem configuração");
      el("finanAgents").replaceChildren();
      for(const agent of value.agents){
        const row=document.createElement("div");row.className="row";row.style.margin="10px 0";
        const name=document.createElement("span");name.textContent=agent.id+" · "+agent.name+" · "+(agent.paused?"pausado":"espera");
        const run=document.createElement("button");run.textContent="Executar";run.onclick=()=>act(async()=>{await api("run",{agent:agent.id,month:selMonth});setTimeout(refresh,800);});
        const pause=document.createElement("button");pause.textContent=agent.paused?"Ativar":"Pausar";pause.onclick=()=>act(async()=>{await api("pause",{agent:agent.id,paused:!agent.paused});await refresh();});
        row.append(name,run,pause);el("finanAgents").append(row);
      }
      el("learningList").replaceChildren();
      for(const knowledge of value.learning.knowledge){
        const row=document.createElement("div");row.className="panel";
        const text=document.createElement("p");text.textContent=knowledge.key+" · "+JSON.stringify(knowledge.value)+" · "+knowledge.status+" · confiança "+knowledge.confidence+" · "+knowledge.date;
        row.append(text);
        for(const [action,label] of [["approve","Aprovar"],["reject","Rejeitar"],["edit","Editar"],["rollback","Desfazer"],["delete","Excluir"]]){
          const button=document.createElement("button");button.textContent=label;
          button.onclick=()=>act(async()=>{if(action==="delete"&&!confirm("Excluir este aprendizado e bloquear sua reaprendizagem?"))return;const edited=action==="edit"?prompt("Novo valor"):undefined;if(action==="edit"&&edited===null)return;await api("learning",{action,id:knowledge.id,value:edited});refresh();});row.append(button);
        }
        el("learningList").append(row);
      }
      el("learningPause").textContent=value.learning.paused?"Ativar aprendizagem":"Pausar aprendizagem";
      el("learningPause").onclick=()=>act(async()=>{await api("learning",{action:"settings",mode:value.learning.mode,paused:!value.learning.paused});refresh();});
      el("finanResults").textContent=JSON.stringify(value.jobs.slice(-5),null,2);
    }catch(error){el("finanStatus").textContent=error.message;}
  }
  async function act(fn){try{await fn();}catch(e){el("finanStatus").textContent=e.message;}}
  function show(){closeCoverNow();el("finanPanel").hidden=false;el("finanPanel").scrollIntoView({block:"start"});}
  open.onclick=show;
  el("finanClose").onclick=()=>{el("finanPanel").hidden=true;};
  el("finanConnect").onsubmit=e=>{e.preventDefault();key=el("finanKey").value.trim();el("finanKey").value="";refresh();};
  el("finanRefresh").onclick=refresh;
  el("learningAdd").onclick=()=>act(async()=>{const key=prompt("Nome da preferência");if(!key)return;const value=prompt("Valor da preferência");if(value===null)return;if(confirm("Guardar esta preferência para consultas futuras?")){await api("learning",{action:"record",key,value,confirm:true});refresh();}});
  el("learningDaily").onclick=()=>act(async()=>{await api("learning",{action:"consolidate"});refresh();});
  document.querySelectorAll("[data-report]").forEach(button=>button.onclick=()=>act(async()=>{const response=await fetch("/api/report?month="+selMonth+"&format="+button.dataset.report,{headers:{Authorization:"Bearer "+key}});if(!response.ok)throw Error("Falha ao gerar relatório.");const url=URL.createObjectURL(await response.blob());const link=document.createElement("a");link.href=url;link.download="relatorio."+button.dataset.report;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}));

  el("finanUpload").onclick=()=>act(async()=>{if(confirm("Salvar o estado deste navegador no servidor? A versão atual será substituída.")){const result=await api("state",{state,rev,confirm:true});rev=result.rev;el("finanStatus").textContent="Cópia salva no banco protegido."; }});
  el("finanDownload").onclick=()=>act(async()=>{if(confirm("Substituir os dados deste navegador pela cópia do servidor? Exporte seu JSON antes de continuar.")){const v=await api("state");state=Object.assign(blank(),v.state);rev=v.rev;applyCfg();save();render();el("finanStatus").textContent="Cópia carregada."; }});
  el("finanBackup").onclick=()=>act(async()=>{const response=await fetch("/api/backup",{headers:{Authorization:"Bearer "+key}});if(!response.ok)throw Error("Falha no backup.");const url=URL.createObjectURL(await response.blob());const a=document.createElement("a");a.href=url;a.download="finan-backup.enc";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  assistant.onclick=()=>{
    const query=prompt("Pergunte sobre saldo, despesas, receitas, parcelas ou metas do mês selecionado.");
    if(!query)return;
    build();
    const current=ITEMS.filter(i=>inM(i,selMonth));
    const incoming=current.filter(i=>!isOut(i)).reduce((sum,i)=>sum+Math.round(i.val*100),0);
    const outgoing=current.filter(isOut).reduce((sum,i)=>sum+Math.round(i.val*100),0);
    let answer;
    if(/parcel/i.test(query))answer="Parcelas futuras conhecidas "+BRL.format(ITEMS.filter(i=>!i.ign&&isOut(i)&&i.mEnd>selMonth).reduce((sum,i)=>sum+i.val*(i.mEnd-Math.max(selMonth,i.m-1)),0));
    else if(/meta/i.test(query))answer="Metas cadastradas "+Object.keys(state.alvos||{}).length+". Consulte Investir para valores e prazos.";
    else if(/receita|entrada/i.test(query))answer="Receitas "+BRL.format(incoming/100);
    else if(/despesa|gasto|saida|saída/i.test(query))answer="Despesas "+BRL.format(outgoing/100);
    else if(/saldo|sobr/i.test(query))answer="Diferença entre receitas e despesas "+BRL.format((incoming-outgoing)/100);
    else answer="Posso consultar receitas, despesas, saldo calculado, parcelas e metas.";
    alert(answer+"\nPeríodo "+fmtMLong(selMonth)+"\nFonte dos cálculos · lançamentos deste navegador\nAtualização "+(state.atualizado||"sem importação")+"\nDados históricos disponíveis. IA externa desligada.");
  };
})();
