(function(){
  const main=document.querySelector("main");
  main.insertAdjacentHTML("beforeend",'<section id="finanPanel" class="panel" hidden><header><h2>Inteligência</h2><button id="finanClose">Voltar</button></header><p id="finanStatus" role="status">Servidor desconectado. As funções locais continuam disponíveis.</p><form id="finanConnect" class="form"><label>Endereço do servidor / túnel HTTPS<input id="finanServerURL" type="url" placeholder="https://seu-tunel.trycloudflare.com"></label><label>Nome deste dispositivo<input id="finanDeviceName" maxlength="80" value="Meu dispositivo" required></label><label><input id="finanRemember" type="checkbox" checked>Lembrar este dispositivo (até 30 dias)</label><label>Chave de autorização inicial<input id="finanKey" type="password" autocomplete="off"></label><button>Conectar servidor</button><button type="button" id="finanSaveURL">Salvar / atualizar endereço</button><button type="button" id="finanReconnect">Reconectar</button><button type="button" id="finanLogout">Sair e revogar este dispositivo</button></form><p>A chave original é usada somente na autorização e não é guardada. Cada sessão usa uma chave de dispositivo não exportável.</p><div id="finanTools" hidden><div class="row"><button id="finanUpload">Salvar cópia no servidor</button><button id="finanDownload">Carregar cópia do servidor</button><button id="finanRefresh">Atualizar</button><button id="finanBackup">Backup criptografado</button></div><p id="finanInfo"></p><div id="finanAgents"></div><h3>Relatórios</h3><label>Período<select id="reportPeriod"><option value="month">Mês selecionado</option><option value="year">Ano selecionado</option><option value="week">Semana</option><option value="custom">Personalizado</option></select></label><label>Início da semana<input id="reportStart" type="date"></label><div class="row"><button data-report="html">HTML / PDF por impressão</button><button data-report="csv">CSV</button><button data-report="xlsx">Excel</button></div><label>Fim do relatório personalizado<input id="reportEnd" type="date"></label><label>Categoria opcional<input id="reportCategory"></label><label>Responsável opcional<input id="reportPerson"></label><h3>Aprendizagem</h3><p>Preferências confirmadas e memórias em revisão. A exclusão bloqueia a reaprendizagem da mesma chave. Backups antigos conservam versões anteriores.</p><div class="row"><button id="learningPause">Pausar / ativar</button><button id="learningAdd">Registrar preferência</button><button id="learningDaily">Consolidar agora</button></div><p id="learningMetrics"></p><div class="row"><label>Tipo de memória<select id="learningType"><option value="">Todos</option><option>episódica</option><option>semântica</option><option>procedimental</option><option>preferências</option><option>desempenho</option><option>estratégica</option></select></label><label>Estado<select id="learningStatus"><option value="">Todos</option><option>ativo</option><option>revisão</option><option>conflito</option><option>rejeitado</option></select></label></div><div id="learningList"></div><h3>Resultados</h3><pre id="finanResults" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre></div></section>');
  const bar=document.querySelector(".tabs") || document.querySelector("nav");
  const open=document.createElement("button");open.textContent="Inteligência";open.type="button";open.id="finanOpen";document.querySelector(".monthbar").append(open);
  open.style.flexShrink="0";
  const assistant=document.createElement("button");assistant.type="button";assistant.id="finanAssistant";assistant.textContent="Assistente";
  const avatar=document.createElement("img");avatar.src="__CAPI_AVATAR__";avatar.width=38;avatar.height=31;avatar.alt="";avatar.style.imageRendering="pixelated";avatar.hidden=localStorage.getItem("finan-hide-capi")==="1";assistant.prepend(avatar);assistant.style.cssText="position:fixed;right:12px;bottom:90px;z-index:45";
  document.body.append(assistant);
  const cover=document.getElementById("cvConnect");
  if(cover)cover.insertAdjacentHTML("afterbegin",'<img src="__CAPI__" width="116" height="158" alt="Capi dá as boas-vindas" style="image-rendering:pixelated"><button type="button" id="hideCapi" class="ghost">Ocultar Capi</button>');
  const hide=localStorage.getItem("finan-hide-capi")==="1";
  if(cover){cover.querySelector("img").hidden=hide;document.getElementById("hideCapi").onclick=()=>{const image=cover.querySelector("img");image.hidden=!image.hidden;localStorage.setItem("finan-hide-capi",image.hidden?"1":"0");avatar.hidden=image.hidden;};}
  const connection=document.createElement("span");connection.className="pill";connection.id="serverConnection";connection.setAttribute("role","status");connection.textContent="Servidor desconectado";document.querySelector(".brand").append(connection);
  window.addEventListener("offline",()=>{connection.textContent="Offline · funções locais disponíveis";});
  const renderedChats=new Set();
  let key="",rev=null,assistantContext=null,reportPreferenceLoaded=false;
  const el=id=>document.getElementById(id);
  async function api(url,data){
    const r=await window.finanConnection.request("/api/"+url,{method:data?"POST":"GET",headers:data?{"Content-Type":"application/json"}:{},body:data?JSON.stringify(data):undefined});
    const value=await r.json();if(!r.ok)throw Error(value.error);return value;
  }
  window.finanAPI=api;
  window.finanDownload=async(path,name)=>{
    const response=await window.finanConnection.request("/api/"+path);
    if(!response.ok)throw Error("Não foi possível baixar o arquivo.");
    const url=URL.createObjectURL(await response.blob()),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  window.finanRestore=async(file)=>{
    if(!window.finanConnection.hasSession)throw Error("Conecte o servidor para restaurar o cofre.");
    if(!file||file.size>24*1024*1024+28)throw Error("Selecione um backup criptografado de até 24 MiB.");
    const response=await window.finanConnection.request("/api/restore",{method:"POST",headers:{"X-Finan-Confirm":"restore","Content-Type":"application/octet-stream"},body:file});
    const result=await response.json();if(!response.ok)throw Error(result.error);rev=null;renderedChats.clear();assistantContext=null;el("assistantHistory").replaceChildren();return result;
  };
  function renderMemory(value){
      el("learningList").replaceChildren();
      const memories=value.learning.knowledge;
      const active=memories.filter(k=>k.status==="ativo");
      el("learningMetrics").textContent=active.length+" conhecimentos ativos · "+active.filter(k=>k.type==="preferências").length+" preferências · "+active.filter(k=>k.type==="procedimental").length+" regras · "+value.learning.events.filter(e=>e.source==="corrections").length+" correções registradas";
      const filtered=memories.filter(k=>(!el("learningType").value||k.type===el("learningType").value)&&(!el("learningStatus").value||k.status===el("learningStatus").value)).slice(-100).reverse();
      if(!filtered.length)el("learningList").textContent="Nenhum aprendizado para estes filtros.";
      for(const knowledge of filtered){
        const row=document.createElement("div");row.className="panel";
        const text=document.createElement("p");text.textContent=knowledge.key+" · "+formatResult(knowledge.value)+" · "+knowledge.type+" · "+knowledge.status+" · confiança "+knowledge.confidence+" · agente "+knowledge.agent+" · "+knowledge.date;
        row.append(text);
        for(const [action,label] of [["approve","Aprovar"],["reject","Rejeitar"],["edit","Editar"],["rollback","Desfazer"],["delete","Excluir"]]){
          const button=document.createElement("button");button.textContent=label;
          button.onclick=()=>act(async()=>{if(action==="delete"&&!confirm("Excluir este aprendizado e bloquear sua reaprendizagem?"))return;if(action==="approve"&&knowledge.status==="conflito"&&!confirm("Substituir a preferência explícita anterior por este valor?"))return;let edited=action==="edit"?prompt("Novo valor (texto ou JSON)",JSON.stringify(knowledge.value)):undefined;if(action==="edit"&&edited===null)return;if(action==="edit"){try{edited=JSON.parse(edited);}catch{}}await api("learning",{action,id:knowledge.id,value:edited});refresh();});row.append(button);
        }
        if(knowledge.key.startsWith("category:")&&knowledge.status==="ativo"){
          const apply=document.createElement("button");apply.type="button";apply.textContent="Aplicar regra com prévia";
          apply.onclick=()=>act(async()=>{
            const preview=await api("learning/apply",{id:knowledge.id});
            if(confirm("Aplicar "+preview.target+" para "+preview.merchant+"? "+preview.affected+" lançamentos sem correção manual podem ser reclassificados.")){
              await api("learning/apply",{id:knowledge.id,confirm:true,rev:preview.rev});refresh();
            }
          });row.append(apply);
        }
        const permissions=document.createElement("button");permissions.type="button";permissions.textContent="Permissões e validade";
        permissions.onclick=()=>act(async()=>{
          const ids=prompt("Agentes permitidos, separados por vírgula. Vazio mantém a política por finalidade.",(knowledge.agents||[]).join(","));if(ids===null)return;
          const until=prompt("Validade ISO opcional (AAAA-MM-DD). Vazio remove a validade.",knowledge.validUntil||"");if(until===null)return;
          await api("learning",{id:knowledge.id,action:"metadata",value:{agents:ids.trim()?ids.split(",").map(Number):undefined,validUntil:until||null}});refresh();
        });row.append(permissions);
        el("learningList").append(row);
      }
  }
  async function refresh(){
    try{
      const value=await api("status");
      if(rev===null)rev=value.rev;
      const pl=value.drive?.pluggy;if(pl?.lastRead&&pl.lastRead!==ultimoPluggy){ultimoPluggy=pl.lastRead;try{const v=await api("state");trazerPluggy(v.state||{});}catch(e){}}
      el("finanStatus").textContent="Servidor conectado · última importação "+(value.lastImport||"ausente");
      connection.textContent="Servidor conectado";connection.title="Última importação "+(value.lastImport||"ausente");
      el("finanTools").hidden=false;
      el("finanInfo").textContent="Fila com "+value.concurrency+" tarefa simultânea · RAM "+Math.round(value.memory/1048576)+" MB · "+(value.resources?.rendering?"Renderização detectada · ":"")+(value.resources?.pressure?"Pouca memória livre · ":"")+"Drive "+(value.drive.provider||"sem configuração");
      el("finanAgents").replaceChildren();
      for(const agent of value.agents){
        const row=document.createElement("div");row.className="row";row.style.margin="10px 0";
        const job=value.jobs.filter(j=>j.agent===agent.id).at(-1);
        const name=document.createElement("span");name.textContent=agent.id+" · "+agent.name+" · "+(agent.paused?"pausado":job?.status||"espera")+" · última execução "+(agent.last||"ausente")+" · próxima "+(agent.nextExecution||"manual / por evento");
        const run=document.createElement("button");run.textContent="Executar";run.onclick=()=>act(async()=>{const product=agent.id===10?prompt("Nome público do produto, sem informações financeiras",agent.plannedPurchase||""):undefined;if(product===null)return;await enviarDados();await api("run",{agent:agent.id,month:selMonth,product});setTimeout(refresh,800);});
        const pause=document.createElement("button");pause.textContent=agent.paused?"Ativar":"Pausar";pause.onclick=()=>act(async()=>{await api("pause",{agent:agent.id,paused:!agent.paused});await refresh();});
        const configure=document.createElement("button");configure.textContent=agent.id===10?"Monitoramento":"Frequência";configure.onclick=()=>act(async()=>{if(agent.id===10){document.querySelector('[data-intel="overview"]').click();el("watchProduct").focus();return;}const input=prompt(agent.id===2?"Intervalo de leitura do Drive em minutos (15 a 1440).":"Intervalo em minutos. Use 0 para execução manual.",agent.id===2?value.settings.driveMinutes:agent.minutes??(agent.id===12?1440:0));if(input===null)return;await api("settings",agent.id===2?{driveMinutes:Number(input)}:{agent:agent.id,minutes:Number(input)});refresh();});
        row.append(name,run,pause,configure);
        const skills=document.createElement("details"),summary=document.createElement("summary");summary.textContent="Competências vinculadas";skills.append(summary);for(const skill of agent.skills||[]){const p=document.createElement("p");p.textContent=skill.name;skills.append(p);}row.append(skills);el("finanAgents").append(row);
      }
      renderMemory(value);
      el("learningPause").textContent=value.learning.paused?"Ativar aprendizagem":"Pausar aprendizagem";
      el("learningPause").onclick=()=>act(async()=>{await api("learning",{action:"settings",mode:value.learning.mode,paused:!value.learning.paused});refresh();});
      el("finanResults").textContent=value.jobs.slice(-5).map(job=>"Agente "+job.agent+" · "+job.status+"\n"+(job.error||formatResult(job.output||{}))).join("\n\n");
      if(!reportPreferenceLoaded&&value.reportPreferences){if(["month","year","week","custom"].includes(value.reportPreferences.period))el("reportPeriod").value=value.reportPreferences.period;reportPreferenceLoaded=true;}
      renderOperations(value);
      window.dispatchEvent(new CustomEvent("finan:status",{detail:value}));
      for(const chat of value.chat||[]){
        if(renderedChats.has(chat.id))continue;
        renderedChats.add(chat.id);
        const question=document.createElement("p");question.textContent=chat.query;
        const answer=document.createElement("pre");answer.style.whiteSpace="pre-wrap";answer.textContent=formatResult(chat.output)+"\n"+chat.source+" · "+fmtMLong(chat.month);
        el("assistantHistory").append(question,answer);
      }
    }catch(error){connection.textContent="Servidor desconectado";el("finanStatus").textContent=error.message;}
  }
  // Os agentes trabalham com os dados do servidor. Antes de executar, envia o que este aparelho tem a mais
  // (arquivos, lançamentos ou correções que o servidor ainda não recebeu). Assim o agente não fica "sem dados".
  // extratos e faturas que o servidor puxou do Open Finance (Meu Pluggy) entram também neste aparelho
  let ultimoPluggy=null;
  function trazerPluggy(srv){
    const sp=(srv.arquivos||[]).filter(f=>f.origem==="pluggy"),bp=(state.arquivos||[]).filter(f=>f.origem==="pluggy"),sig=l=>l.map(f=>f.nome+"|"+f.mod).sort().join(",");
    if(!sp.length||sig(sp)===sig(bp))return false;
    state.arquivos=(state.arquivos||[]).filter(f=>f.origem!=="pluggy").concat(sp);save();render();
    el("finanStatus").textContent="Open Finance: "+sp.length+" arquivo(s) atualizados do servidor.";return true;
  }
  async function enviarDados(forcar){
    if(!key)return false;
    const v=await api("state");trazerPluggy(v.state||{});const srv=v.state||{},nomes=x=>new Set((x.arquivos||[]).map(f=>f.nome+"|"+(f.mod||f.size||"")));
    const a=nomes(state),b=nomes(srv),falta=[...a].some(n=>!b.has(n)),mais=(state.manuais||[]).length>(srv.manuais||[]).length||Object.keys(state.edicoes||{}).length>Object.keys(srv.edicoes||{}).length;
    if(!forcar&&!falta&&!mais){rev=v.rev;return false;}
    const result=await api("state",{state,rev:v.rev,confirm:true});rev=result.rev;
    el("finanStatus").textContent="Enviei os dados deste aparelho para o servidor ("+(state.arquivos||[]).length+" arquivo(s)).";return true;
  }
  window.finanEnviarDados=enviarDados;
  async function act(fn){try{await fn();}catch(e){el("finanStatus").textContent=e.message;}}
  function show(){closeCoverNow();el("finanPanel").hidden=false;el("finanPanel").scrollIntoView({block:"start"});}
  open.onclick=show;
  el("finanClose").onclick=()=>{el("finanPanel").hidden=true;};
  el("finanConnect").onsubmit=e=>{e.preventDefault();act(async()=>{let master=el("finanKey").value.trim();el("finanKey").value="";try{await window.finanConnection.connect({url:el("finanServerURL").value,key:master,name:el("finanDeviceName").value,remember:el("finanRemember").checked});key="session";await refresh();}finally{master="";}});};
  el("finanSaveURL").onclick=()=>act(async()=>{await window.finanConnection.setURL(el("finanServerURL").value);if(window.finanConnection.hasSession){key="session";await refresh();}});
  el("finanReconnect").onclick=()=>act(async()=>{await window.finanConnection.reconnect();if(window.finanConnection.hasSession){key="session";await refresh();}});
  el("finanLogout").onclick=()=>act(async()=>{if(confirm("Revogar a sessão e esquecer este dispositivo?"))await window.finanConnection.logout();});
  window.addEventListener("finan:connection",event=>{key=event.detail.hasSession?"session":"";connection.textContent=event.detail.state==="connected"?(el("finanTools").hidden?"Carregando dados do servidor…":"Servidor conectado"):event.detail.message;el("finanStatus").textContent=event.detail.message;if(!key)el("finanTools").hidden=true;});
  window.finanConnection.ready.then(async remembered=>{el("finanServerURL").value=window.finanConnection.url;if(remembered){try{await window.finanConnection.reconnect();key="session";await refresh();}catch(e){el("finanStatus").textContent=e.message;}}});
  el("finanRefresh").onclick=refresh;
  el("reportStart").value=isoD(new Date());el("reportEnd").value=isoD(new Date());
  el("learningAdd").onclick=()=>act(async()=>{const key=prompt("Nome da preferência");if(!key)return;const value=prompt("Valor da preferência");if(value===null)return;if(confirm("Guardar esta preferência para consultas futuras?")){let parsed=value;try{parsed=JSON.parse(value);}catch{}await api("learning",{action:"record",key,value:parsed,confirm:true});refresh();}});
  el("learningDaily").onclick=()=>act(async()=>{await api("learning",{action:"consolidate"});refresh();});
  document.querySelectorAll("[data-report]").forEach(button=>button.onclick=()=>act(async()=>{const response=await window.finanConnection.request("/api/report?month="+selMonth+"&format="+button.dataset.report+"&period="+el("reportPeriod").value+"&start="+el("reportStart").value+"&end="+el("reportEnd").value+"&category="+encodeURIComponent(el("reportCategory").value)+"&person="+encodeURIComponent(el("reportPerson").value));if(!response.ok)throw Error("Falha ao gerar relatório.");const url=URL.createObjectURL(await response.blob());const link=document.createElement("a");link.href=url;link.download="relatorio."+button.dataset.report;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}));

  el("finanUpload").onclick=()=>act(async()=>{if(confirm("Salvar o estado deste navegador no servidor? A versão atual será substituída.")){const result=await api("state",{state,rev,confirm:true});rev=result.rev;el("finanStatus").textContent="Cópia salva no banco protegido."; }});
  el("finanDownload").onclick=()=>act(async()=>{if(confirm("Substituir os dados deste navegador pela cópia do servidor? Exporte seu JSON antes de continuar.")){const v=await api("state");if(window.finanOffline?.privateMode)await finanOffline.acceptServerCopy();state=Object.assign(blank(),v.state);rev=v.rev;applyCfg();save();render();el("finanStatus").textContent="Cópia carregada.";window.dispatchEvent(new CustomEvent("finan:data-loaded",{detail:{rev:v.rev}})); }});
  el("finanBackup").onclick=()=>act(async()=>{const response=await window.finanConnection.request("/api/backup");if(!response.ok)throw Error("Falha no backup.");const url=URL.createObjectURL(await response.blob());const a=document.createElement("a");a.href=url;a.download="finan-backup.enc";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});

  function formatResult(value,field=""){
    const labels={personId:"Participante",userId:"Integrante",actor:"Registrado por",custodianId:"Responsável pelo caixa",invested:"Valor aplicado na hipótese",interest:"Juros calculados",realValue:"Valor real na inflação hipotética",presentValue:"Valor presente",planning:"Planejamento autorizado",comparison:"Comparação da compra",hypotheticalIncome:"Renda hipotética",openingBalanceAssumption:"Saldo inicial informado para simular",bankBalanceKnown:"Saldo bancário conhecido",knownMonthlyMargin:"Margem mensal declarada",withinDeclaredMargin:"Cabe na margem declarada",portfolio:"Posições autorizadas",financialChange:"Alteração financeira executada",possibleRecoveries:"Reembolsos declarados para vincular",requiresDestination:"Vinculação à despesa necessária",requiresReconciliation:"Conferir participações",declaredScope:"Uso declarado da assinatura",planningStatus:"Situação do planejamento",cash:"Caixa conjunto",cashProjection:"Projeção do caixa conjunto",confirmedContributions:"Contribuições confirmadas",expectedPayments:"Pagamentos esperados",fundingNeeded:"Contribuição conjunta necessária",ownContributed:"Minha contribuição confirmada no período",needsReview:"Precisa de conferência",memberTransfers:"Projeção das minhas participações",internalTransfersExcludedFromIncome:"Transferências internas excluídas da renda",scope:"Escopo",groupId:"Grupo",incomeComplete:"Renda autorizada por todos",declaredIncome:"Renda declarada",confirmedPayments:"Pagamentos originais confirmados",plannedMargin:"Margem planejada",sharing:"Compartilhamentos",participations:"Participações",receipts:"Recebimentos",charges:"Cobranças",expectedRecoveries:"Recuperações esperadas",expectedPayables:"Participações a pagar",alreadyReceivedForCycle:"Já recebido para estes ciclos",remainingWithExpected:"Diferença incluindo valores esperados",amount:"Devido",received:"Recebido",issues:"Conferências necessárias",quality:"Avaliação das execuções",evaluated:"Execuções concluídas",failed:"Falhas de execução",agentOutputs:"Conferência das saídas dos agentes",valid:"Valores válidos",issues:"Problemas",baselineMonth:"Mês da referência",reductionPlans:"Planos de redução de despesas",monthlyTarget:"Despesa mensal pretendida",withinTarget:"Dentro do valor planejado",periodComplete:"Período completo conferido",startMonth:"Início do plano",pattern:"Evidência do padrão",variationCoefficient:"Variação relativa dos valores",availableMonthlyMargin:"Margem mensal conhecida",contributionWithinKnownIncome:"Aporte cabe na renda conhecida",suggestedLimits:"Limites sugeridos pelo histórico",monthlyCents:"Limite mensal sugerido",adjustments:"Ajustes de orçamento para confirmação",declaredLimit:"Limite declarado",observed:"Resultado observado",proposed:"Limite proposto",requiresConfirmation:"Exige confirmação",commitmentsEnding:"Compromissos que se encerram",lastMonth:"Último mês",monthlyReleased:"Valor liberado por mês",household:"Família ou responsável",seasonalEvidence:"Anos usados para sazonalidade",adjustment:"Ajuste validado",riskNegative:"Risco de diferença negativa",archive:"Relatório arquivado",created:"Gerado em",period:"Periodicidade",duplicateReviews:"Duplicidades a revisar",suppressed:"Alertas suprimidos por feedback",classified:"Classificação",merchant:"Estabelecimento",flow:"Movimentação",payment:"Forma de pagamento",frequency:"Padrão observado",person:"Responsável",suggested:"Sugestão",plan:"Plano de análises",paused:"Pausado",system:"Sistema",pending:"Tarefas pendentes",knowledgeUsed:"Conhecimentos utilizados",version:"Versão",analyses:"Análises",priorities:"Prioridades",agent:"Agente",recommendations:"Recomendações",potentialMonthly:"Economia mensal simulada",potentialAnnual:"Economia anual simulada",baseline:"Referência congelada",actual:"Realizado informado",outcomes:"Resultados observados",observedChange:"Variação observada",attribution:"Interpretação",zeroBased:"Orçamento base zero",household:"Família",householdRemaining:"Disponibilidade familiar declarada",debtPlan:"Plano de quitação",snowball:"Menor saldo primeiro",avalanche:"Maior taxa primeiro",totalPaid:"Total pago",complete:"Concluído",scenarios:"Cenários",adherence:"Aderência ao orçamento",overBudget:"Limites ultrapassados",covered:"Limites conferidos",monthlyEssentials:"Necessidades mensais",emergencyReserve:"Reserva de emergência",months:"Meses",estimatedMonths:"Meses estimados",acceleratedMonths:"Prazo com aporte 10% maior",overdue:"Prazo ultrapassado",liquidity:"Liquidez e prazos",liquidityDays:"Prazo de liquidez em dias",maturity:"Vencimento",declaredRisk:"Risco declarado",concentration:"Concentração",concentrationIndex:"Índice de concentração",institution:"Instituição",fees:"Juros, multas e tarifas",invoices:"Conferência de faturas",balances:"Conciliação de saldos",installments:"Inconsistências de parcelas",unknownRecurring:"Recorrências a conferir",periodComparison:"Comparação de períodos",current:"Atual",previous:"Anterior",difference:"Diferença",calculated:"Calculado",opening:"Saldo inicial",closing:"Saldo final",start:"Início",end:"Fim",status:"Estado",history:"Histórico",watches:"Produtos monitorados",promotions:"Reduções de preço observadas",affordability:"Capacidade de compra",historicalMonthlyMargin:"Margem mensal histórica",withinKnownMargin:"Comparação com a margem conhecida",within:"Dentro da margem histórica",specifications:"Especificações públicas",value:"Informação",dailyLimit:"Disponível por dia",estimatedExpenses:"Despesas estimadas",optimistic:"Despesas no cenário otimista",conservative:"Despesas no cenário conservador",history:"Histórico usado",count:"Registros",anomalies:"Movimentações incomuns a revisar",transfers:"Possíveis transferências próprias",median:"Mediana histórica",evidence:"Registros usados como evidência",variation:"Variação patrimonial",estimatedReturn:"Rendimento estimado",distribution:"Distribuição patrimonial",type:"Tipo",percentage:"Percentual",month:"Período",income:"Receitas",expenses:"Despesas",balance:"Diferença",source:"Fonte",lastImport:"Última importação",review:"Itens a revisar",description:"Descrição",category:"Categoria",confidence:"Confiança",duplicates:"Possíveis duplicidades",refunds:"Estornos",errors:"Falhas",action:"Orientação",subscriptions:"Assinaturas",smallPurchases:"Pequenos gastos",increases:"Aumentos",avoidable:"Gastos evitáveis",protectedCategories:"Categorias protegidas",base:"Base",groups:"Grupos 50/30/20",percentages:"Percentuais",limits:"Limites",projection:"Projeção",committed:"Comprometido",coverage:"Cobertura",total:"Total",contributions:"Aportes",holdings:"Investimentos",limitation:"Dados adicionais",goals:"Metas",name:"Nome",target:"Objetivo",saved:"Acumulado",remaining:"Restante",deadline:"Prazo",monthlyContribution:"Aporte mensal necessário",alerts:"Alertas",message:"Mensagem",offers:"Ofertas",product:"Produto",date:"Consulta",shipping:"Frete",title:"Título",cents:"Valor",categories:"Categorias",nec:"Necessidades",des:"Desejos",pou:"Poupança e dívidas"};
    const money=new Set(["invested","interest","realValue","presentValue","confirmedContributions","expectedPayments","fundingNeeded","ownContributed","declaredIncome","confirmedPayments","plannedMargin","income","expenses","balance","base","dailyLimit","estimatedExpenses","optimistic","conservative","median","variation","estimatedReturn","committed","total","contributions","target","saved","remaining","monthlyContribution","potentialMonthly","potentialAnnual","baseline","actual","observedChange","householdRemaining","totalPaid","monthlyEssentials","current","previous","difference","calculated","opening","closing","historicalMonthlyMargin","cents","nec","des","pou","availableMonthlyMargin","monthlyCents","declaredLimit","observed","proposed","monthlyReleased","adjustment","monthlyTarget","amount","received","expectedRecoveries","expectedPayables","alreadyReceivedForCycle","remainingWithExpected"]);
    if(value===null||value===undefined)return "Dados ausentes";
    if(field==='comparison'&&Number.isSafeInteger(value?.cash)&&Number.isSafeInteger(value?.total)&&Number.isSafeInteger(value?.presentValue))return 'À vista com custos: '+BRL.format(value.cash/100)+' · Parcelado com custos: '+BRL.format(value.total/100)+' · Valor presente: '+BRL.format(value.presentValue/100)+' · Diferença: '+BRL.format(value.difference/100)+'\n'+value.assumptions;
    if(typeof value==="object"&&Object.hasOwn(value,"grossPaid")&&Object.hasOwn(value,"netCurrent")){const names={grossExpense:"Despesa bruta",grossPaid:"Valor original pago",ownPortion:"Minha participação",received:"Recuperado",pending:"A receber",paidOut:"Participações pagas",netCurrent:"Desembolso líquido atual",expectedFinal:"Custo final esperado"};return Object.entries(value).map(([k,n])=>(names[k]||k)+" · "+BRL.format(n/100)).join("\n");}
    if(typeof value==="boolean")return value?"Sim":"Não";
    if(typeof value==="number"&&["v","val","avg"].includes(field))return BRL.format(value);
    if(typeof value==="number"&&field==="percentage")return value.toLocaleString("pt-BR")+"%";
    if(typeof value==="number")return ["month","lastMonth","startMonth","baselineMonth"].includes(field)?fmtMLong(value):money.has(field)?BRL.format(value/100):String(value);
    if(Array.isArray(value))return value.length?value.map(item=>formatResult(item)).join("\n\n"):"Sem itens";
    if(field==="percentages")return Object.entries(value).map(([key,item])=>(labels[key]||key)+" "+item+"%").join(", ");
    if(typeof value==="object")return Object.entries(value).filter(([key])=>!["id","file","reference"].includes(key)).map(([key,item])=>(labels[key]||key)+" · "+formatResult(item,key)).join("\n");
    return String(value);
  }
  window.finanFormatResult=formatResult;
  const tools=el("finanTools");
  tools.insertAdjacentHTML("beforeend",`<h3>Automação e servidor</h3>
    <div class="row"><button id="googleConnect">Conectar Google Drive</button><button id="googleFolder">Selecionar pasta por ID</button><button id="googleDisconnect">Desconectar Google</button><button id="driveToggle">Ativar / desconectar Drive</button><button id="driveSync">Sincronizar agora</button><button id="serverSettings">Configurar fila</button></div>
    <div id="driveFiles"></div><h3>Alertas</h3><div id="financialAlerts"></div><h3>Lembretes pessoais</h3><button id="reminderAdd">Criar lembrete</button><div id="remindersList"></div><h3>Agentes personalizados</h3><button id="customCreate">Criar agente</button><div id="customList"></div>
    <h3>Previsões e resultados</h3><button id="freezeForecast">Registrar previsão do mês selecionado</button><div id="forecastsList"></div>
    <h3>Tarefas em andamento</h3><div id="activeJobs"></div>
    <h3>Fontes da aprendizagem</h3><select id="learningMode" aria-label="Frequência da aprendizagem"><option>híbrido</option><option>imediato</option><option>diário</option></select><div id="learningSources"></div>`);
  let latest;
  function button(label,run){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>act(run);return b;}
  function renderOperations(value){
    latest=value;
    el("learningType").onchange=()=>renderMemory(latest);
    el("learningStatus").onchange=()=>renderMemory(latest);
    el("googleConnect").disabled=!value.drive.oauthConfigured;
    el("googleConnect").title=value.drive.oauthConfigured?"Autorizar apenas arquivos compartilhados com o aplicativo":"Configure as credenciais OAuth no servidor.";
    el("googleDisconnect").disabled=!value.drive.authorized;
    el("googleFolder").disabled=!value.drive.authorized;
    el("driveFiles").replaceChildren();
    for(const f of value.files||[]){
      const row=document.createElement("p");row.textContent=f.name+" · "+f.status;
      if(f.status==="erro")row.append(button("Tentar leitura novamente",async()=>{await api("files/retry",{id:f.id});await api("run",{agent:2});refresh();}));
      if(f.status==="revisão")for(const accept of [true,false])row.append(button(accept?"Aceitar revisão":"Manter original",async()=>{if(confirm("Confirmar a decisão sobre este arquivo?")){await api("files/review",{id:f.id,accept,confirm:true});refresh();}}));
      el("driveFiles").append(row);
    }
    el("financialAlerts").replaceChildren();
    for(const item of value.alerts||[]){
      const row=document.createElement("p");row.textContent=item.date+" · "+item.message+" · "+item.priority;el("financialAlerts").append(row);
    }
    if(!(value.alerts||[]).length)el("financialAlerts").textContent="Nenhum alerta gerado. Execute o Secretário para atualizar.";
    el("remindersList").replaceChildren();
    for(const item of value.reminders||[]){
      const row=document.createElement("p");row.textContent=item.title+" · "+item.date+(item.monthly?" · mensal":"");
      row.append(button("Marcar obrigação conferida",async()=>{if(confirm("Confirmar que esta obrigação foi atendida?")){await api("domain",{action:"reminder-paid",id:item.id,confirm:true});refresh();}}));
      row.append(button("Editar",async()=>{const title=prompt("Título",item.title);if(title===null)return;const date=prompt("Data AAAA-MM-DD",item.date);if(date===null)return;if(confirm("Salvar alterações do lembrete?")){await api("reminders",{id:item.id,title,date,monthly:item.monthly,confirm:true});refresh();}}));
      row.append(button("Excluir",async()=>{if(confirm("Excluir este lembrete?")){await api("reminders",{action:"delete",id:item.id,confirm:true});refresh();}}));el("remindersList").append(row);
    }
    el("customList").replaceChildren();
    for(const c of value.custom||[]){
      const row=document.createElement("p");row.textContent=c.name+" · "+(c.paused?"pausado":"ativo")+" · "+c.minutes+" min";
      row.append(button("Executar",async()=>{await api("custom/run",{id:c.id,month:selMonth});refresh();}),button(c.paused?"Ativar":"Pausar",async()=>{await api("custom",{action:"pause",id:c.id,paused:!c.paused});refresh();}),button("Excluir",async()=>{if(confirm("Excluir agente personalizado?")){await api("custom",{action:"delete",id:c.id});refresh();}}));
      row.append(button("Editar",async()=>{const name=prompt("Nome do agente",c.name);if(name===null)return;const category=prompt("Categoria opcional",c.category);if(category===null)return;const minutes=prompt("Intervalo em minutos (0 para manual)",c.minutes);if(minutes===null)return;const manifest={name,task:c.task,category,minutes:Number(minutes)};const preview=await api("custom",{action:"preview",manifest});if(confirm("Prévia sintética\n"+formatResult(preview.result)+"\nSalvar alterações?")){await api("custom",{action:"save",id:c.id,manifest,confirm:true});refresh();}}));el("customList").append(row);
    }
    el("activeJobs").replaceChildren();
    for(const j of value.jobs.filter(j=>["fila","executando"].includes(j.status))){
      const row=document.createElement("p");row.textContent="Agente "+j.agent+" · "+j.status;
      row.append(button("Cancelar",async()=>{await api("cancel",{id:j.id});refresh();}));el("activeJobs").append(row);
    }
    el("forecastsList").replaceChildren();
    for(const f of value.forecasts||[]){
      const row=document.createElement("p");row.textContent=fmtMLong(f.month)+" · previsto "+BRL.format(f.predicted/100)+(f.observed===null?" · realizado ausente":" · realizado "+BRL.format(f.observed/100)+" · erro "+BRL.format(f.error/100));
      row.append(button("Informar realizado",async()=>{const input=prompt("Total realizado em reais, para um mês fechado.");if(input===null)return;const actual=Math.round(parseValue(input,false)*100);if(confirm("O período está fechado e todos os dados foram importados?")){await api("forecast",{action:"observe",id:f.id,actual,complete:true});refresh();}}));el("forecastsList").append(row);
    }
    el("learningMode").value=value.learning.mode;
    el("learningSources").replaceChildren();
    const labels={imports:"Novos arquivos",corrections:"Correções",commands:"Comandos",approved:"Sugestões aprovadas",rejected:"Sugestões rejeitadas",outcomes:"Resultados reais"};
    for(const [source,label] of Object.entries(labels)){
      const wrapper=document.createElement("label"),input=document.createElement("input");input.type="checkbox";input.checked=value.learning.sources[source];input.onchange=()=>act(async()=>{await api("learning",{action:"settings",mode:latest.learning.mode,paused:latest.learning.paused,sources:{[source]:input.checked}});refresh();});wrapper.append(input,document.createTextNode(label));el("learningSources").append(wrapper);
    }
  }
  el("learningMode").onchange=()=>act(async()=>{await api("learning",{action:"settings",mode:el("learningMode").value,paused:latest.learning.paused});refresh();});
  el("googleConnect").onclick=()=>act(async()=>{
    if(!confirm("Conectar sua conta usando acesso mínimo aos arquivos autorizados para este aplicativo? Após o retorno do Google, informe novamente a chave local."))return;
    const result=await api("oauth/start",{confirm:true});
    location.assign(result.url);
  });
  el("googleFolder").onclick=()=>act(async()=>{
    const id=prompt("Identificador da pasta existente no Drive. O acesso à pasta não garante acesso a todos os arquivos.");
    if(!id)return;
    const result=await api("drive/folder",{id:id.trim(),confirm:true});
    el("finanStatus").textContent=result.name+" · "+result.warning;
  });
  el("googleDisconnect").onclick=()=>act(async()=>{
    if(!confirm("Desconectar o Google Drive e solicitar a revogação da permissão?"))return;
    const result=await api("oauth/disconnect",{confirm:true});
    await refresh();
    if(!result.revoked)el("finanStatus").textContent="Conexão local removida. Confira a revogação na sua conta Google, pois o serviço não confirmou a solicitação.";
  });
  el("driveToggle").onclick=()=>act(async()=>{if(confirm("Alterar a sincronização da pasta configurada no servidor?")){await api("drive",{enabled:!latest.drive.enabled,confirm:true});refresh();}});
  el("driveSync").onclick=()=>act(async()=>{await enviarDados();await api("run",{agent:2});refresh();});
  el("serverSettings").onclick=()=>act(async()=>{const input=prompt("Concorrência de 1 a 2",latest.settings.concurrency);if(input===null)return;const economic=confirm("Ativar modo econômico com uma tarefa por vez?");await api("settings",{concurrency:Number(input),economic});refresh();});
  el("freezeForecast").onclick=()=>act(async()=>{await api("forecast",{action:"freeze",month:selMonth});refresh();});
  el("reminderAdd").onclick=()=>act(async()=>{
    const title=prompt("Título do lembrete");if(!title)return;
    const date=prompt("Data no formato AAAA-MM-DD",isoD(new Date()));if(!date)return;
    const monthly=confirm("Repetir todo mês?");
    await api("reminders",{title,date,monthly,confirm:true});refresh();
  });
  el("customCreate").onclick=()=>act(async()=>{
    const name=prompt("Nome do agente");if(!name)return;
    const task=Number(prompt("Número da análise local (1, 3 a 9, 11 ou 12)","5"));
    const category=prompt("Categoria opcional. Deixe em branco para todas.","");if(category===null)return;
    const input=prompt("Intervalo em minutos, ou 0 para execução manual","0");if(input===null)return;
    const manifest={name,task,category,minutes:Number(input)};
    const preview=await api("custom",{action:"preview",manifest});
    if(confirm("Prévia sintética\n"+formatResult(preview.result)+"\nAtivar "+name+"?")){await api("custom",{action:"save",manifest,confirm:true});refresh();}
  });
  const dialog=document.createElement("dialog");dialog.id="assistantDialog";
  dialog.innerHTML='<header><h2>Assistente financeiro</h2><button type="button" id="assistantClose" aria-label="Fechar assistente">Fechar</button></header><div id="assistantHistory" role="log" aria-live="polite"></div><form id="assistantForm"><label>Pergunta<input id="assistantQuestion" maxlength="500" required placeholder="Quanto gastei neste mês?"></label><label><input id="assistantRemember" type="checkbox">Guardar conversa no cofre do servidor</label><button>Enviar</button></form><button id="assistantClear" type="button">Limpar histórico</button><p id="assistantMode">Modo local · IA externa desligada</p>';
  document.body.append(dialog);
  assistant.onclick=()=>dialog.showModal();
  el("assistantClose").onclick=()=>dialog.close();
  el("assistantClear").onclick=()=>act(async()=>{
    if(!confirm("Apagar o histórico desta sessão e a conversa guardada no servidor? Backups antigos conservam versões anteriores."))return;
    if(key)await api("chat/clear",{confirm:true});
    renderedChats.clear();assistantContext=null;el("assistantHistory").replaceChildren();
  });
  el("assistantForm").onsubmit=async event=>{
    event.preventDefault();
    const text=el("assistantQuestion").value;
    const entry=document.createElement("p");entry.textContent=text;el("assistantHistory").append(entry);
    try{
      if(key){
        const result=await api("assistant",{text,month:selMonth,remember:el("assistantRemember").checked,useAI:!!document.getElementById("assistantUseAI")?.checked,context:assistantContext});
        el("assistantMode").textContent=result.aiUsed?"IA externa auxiliou a interpretação; valores calculados localmente.":"Resposta calculada no modo local.";renderedChats.add(result.id);assistantContext={agents:result.agents,month:result.month,filters:result.filters};
        const reply=document.createElement("pre");reply.style.whiteSpace="pre-wrap";reply.textContent=(result.message?result.message+"\n":"")+(result.externalError?result.externalError+"\n":"")+(result.agents?.length?"Agentes consultados: "+result.agents.map(a=>"A"+a).join(", ")+"\n":"")+(result.output?.participations?"Recuperado: "+BRL.format((result.output.sharing?.received||0)/100)+" · A receber: "+BRL.format((result.output.sharing?.pending||0)/100)+"\nÚltima importação: "+(result.output.lastImport||"não informada"):formatResult(result.output))+"\n"+result.source+" · "+fmtMLong(result.month);el("assistantHistory").append(reply);window.dispatchEvent(new CustomEvent("finan:answer",{detail:result}));
        if(result.actionProposal){const run=document.createElement("button");run.type="button";run.textContent=result.actionProposal==="research"?"Pesquisar produto público":"Sincronizar pasta configurada";run.onclick=()=>act(async()=>{const product=result.actionProposal==="research"?prompt("Nome público do produto que deseja pesquisar. Não informe dados pessoais."):undefined;if(product===null)return;if(confirm("Executar esta consulta externa com os parâmetros informados?")){await api("run",{agent:result.actionProposal==="research"?10:2,month:result.month,product});run.textContent="Consulta adicionada à fila";refresh();}});el("assistantHistory").append(run);}
        if(result.preferenceProposal){const save=document.createElement("button");save.type="button";save.textContent="Confirmar preferência: "+result.preferenceProposal.description;save.onclick=()=>act(async()=>{if(confirm(result.preferenceProposal.description+" nas próximas análises?")){await api("assistant-preference",{text,confirm:true});save.disabled=true;save.textContent="Preferência guardada";refresh();}});el("assistantHistory").append(save);}
      }else{
        build();const cur=ITEMS.filter(i=>inM(i,selMonth));const sum=out=>cur.filter(i=>isOut(i)===out).reduce((s,i)=>s+Math.round(i.val*100),0);
        const shared=window.FinanSharing?.conversation(state,RAW_ITEMS,text,{month:selMonth});
        const reply=document.createElement("p");reply.className="fx-answer";reply.textContent=shared?shared.message+"\nÚltima importação: "+(shared.lastImport||"não informada")+"\n"+shared.coverage:/receita|entrada/i.test(text)?"Receitas "+BRL.format(sum(false)/100):/saldo|sobra/i.test(text)?"Diferença "+BRL.format((sum(false)-sum(true))/100):"Despesas "+BRL.format(sum(true)/100);
        reply.append(document.createTextNode(" · Fonte dos cálculos, lançamentos deste navegador · "+fmtMLong(selMonth)+" · atualização "+(state.atualizado||"ausente")));el("assistantHistory").append(reply);if(shared)window.dispatchEvent(new CustomEvent("finan:answer",{detail:{output:shared}}));
      }
    }catch(error){const reply=document.createElement("p");reply.textContent=error.message;el("assistantHistory").append(reply);}
    el("assistantQuestion").value="";
  };
  setInterval(()=>{if(key&&!document.hidden&&!el("finanPanel").hidden)refresh();},5000);
})();
