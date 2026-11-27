(function(){
 const el=id=>document.getElementById(id),api=(path,data)=>window.finanAPI(path,data);
 let latest=null;const dirty=new Set();let notificationLoaded=false;
 const amount=value=>Math.round(parseValue(value,false)*100);
 function section(parent,title,html){
   const node=document.createElement("section");node.className="panel";
   const heading=document.createElement("h3");heading.textContent=title;node.append(heading);
   const body=document.createElement("div");body.innerHTML=html;node.append(body);el(parent).append(node);return node;
 }
 const status=document.createElement("p");status.setAttribute("role","status");el("finanStatus").after(status);
 async function action(fn){try{await fn();await refresh();}catch(error){status.textContent=error.message;status.scrollIntoView({block:"nearest"});}}
 async function refresh(){const value=await api("status");render(value);}
 const ai=section("intel-overview","IA externa opcional",'<p>Apenas termos de intenção autorizados são enviados ao provedor. Cálculos e memória financeira permanecem no servidor. Confira a política de retenção do provedor antes de ativar.</p><form id="aiConfig" class="form"><label>Provedor<select id="aiProvider"><option value="openai">OpenAI</option><option value="gemini">Google Gemini</option></select></label><label>Modelo<input id="aiModel" required maxlength="100"></label><label>Chave privada<input id="aiKey" type="password" autocomplete="off"></label><label>Limite diário<input id="aiLimit" type="number" min="1" max="100" value="10" required></label><label><input id="aiEnabled" type="checkbox">Autorizar o provedor</label><button>Salvar com confirmação</button><button type="button" id="aiErase">Revogar e apagar chave</button></form>');
 el("aiConfig").onsubmit=e=>{e.preventDefault();action(async()=>{
   if(!confirm("Salvar a configuração privada e o consentimento da IA externa?"))return;
   const b={confirm:true,provider:el("aiProvider").value,model:el("aiModel").value,dailyLimit:Number(el("aiLimit").value),enabled:el("aiEnabled").checked};
   if(el("aiKey").value)b.key=el("aiKey").value;
   await api("ai/config",b);el("aiKey").value="";status.textContent="Configuração privada salva.";
 });};
 el("aiErase").onclick=()=>action(async()=>{if(confirm("Revogar o consentimento e excluir a chave do provedor?"))await api("ai/config",{confirm:true,erase:true});});
 const query=document.createElement("label");query.innerHTML='<input id="assistantUseAI" type="checkbox">Usar IA externa nesta pergunta, enviando somente termos de intenção';
 el("assistantForm").insertBefore(query,el("assistantForm").querySelector("button"));el("assistantUseAI").disabled=true;
 section("intel-overview","Planejamento familiar e dívidas",'<form id="householdForm"><div id="householdRows"></div><button id="householdAdd" type="button">Adicionar pessoa</button><button>Salvar família</button></form><form id="debtsForm"><div id="debtRows"></div><label>Pagamento mensal disponível (R$)<input id="debtBudget" inputmode="decimal" placeholder="0,00"></label><button id="debtAdd" type="button">Adicionar dívida</button><button>Salvar dívidas</button></form>');
 function row(parent,values,defs){
   const node=document.createElement("div");node.className="form";
   for(const [key,label,type] of defs){const lab=document.createElement("label"),input=document.createElement("input");lab.textContent=label;input.dataset.field=key;input.value=values[key]??"";input.required=true;input.inputMode=type==="text"?"text":"decimal";lab.append(input);node.append(lab);}
   const remove=document.createElement("button");remove.type="button";remove.textContent="Remover";remove.onclick=()=>{dirty.add(parent==="householdRows"?"householdForm":parent==="debtRows"?"debtsForm":parent);node.remove();};node.append(remove);el(parent).append(node);
 }
 const familyDefs=[["name","Pessoa","text"],["income","Renda mensal (R$)"],["essential","Despesas essenciais (R$)"]];
 const debtDefs=[["name","Dívida","text"],["balance","Saldo devedor (R$)"],["minimum","Pagamento mínimo (R$)"],["rate","Juros mensais (%)"]];
 el("householdAdd").onclick=()=>{dirty.add("householdForm");row("householdRows",{},familyDefs);};el("debtAdd").onclick=()=>{dirty.add("debtsForm");row("debtRows",{},debtDefs);};
 for(const id of ["householdForm","debtsForm"])el(id).addEventListener("input",()=>dirty.add(id));
 function rows(id){return [...el(id).children].map(node=>Object.fromEntries([...node.querySelectorAll("input")].map(input=>[input.dataset.field,input.value])));}
 el("householdForm").onsubmit=e=>{e.preventDefault();action(async()=>{if(!confirm("Salvar os valores declarados da família?"))return;await api("domain",{action:"household",confirm:true,members:rows("householdRows").map(p=>({name:p.name,income:amount(p.income),essential:amount(p.essential)}))});dirty.delete("householdForm");});};
 el("debtsForm").onsubmit=e=>{e.preventDefault();action(async()=>{if(!confirm("Salvar as dívidas e o pagamento mensal declarado?"))return;await api("domain",{action:"debts",confirm:true,budget:amount(el("debtBudget").value),debts:rows("debtRows").map(d=>({name:d.name,balance:amount(d.balance),minimum:amount(d.minimum),monthlyRate:Number(d.rate.replace(",","."))/100}))});dirty.delete("debtsForm");});};
 section("intel-overview","Prioridade e simulação de metas",'<form id="goalAdvanced" class="form"><label>Nome da meta<input id="goalName" required></label><label>Objetivo (R$)<input id="goalTarget" required inputmode="decimal"></label><label>Aporte mensal previsto (R$)<input id="goalContribution" required inputmode="decimal"></label><label>Prazo<input id="goalDeadline" type="month" required></label><label>Prioridade<select id="goalPriority"><option value="normal">Normal</option><option value="alta">Alta</option><option value="baixa">Baixa</option></select></label><button>Salvar com confirmação</button></form>');
 el("goalAdvanced").onsubmit=e=>{e.preventDefault();action(async()=>{if(confirm("Salvar a meta no banco privado?"))await api("domain",{action:"goal",confirm:true,rev:latest.rev,name:el("goalName").value,target:amount(el("goalTarget").value),contribution:amount(el("goalContribution").value),deadline:el("goalDeadline").value,priority:el("goalPriority").value});});};
 section("intel-overview","Pesquisa e monitoramento de preços",'<form id="priceWatchForm" class="form"><label>Produto público<input id="watchProduct" required maxlength="120"></label><label>Preço-alvo (R$)<input id="watchPrice" inputmode="decimal" required></label><label>Intervalo em minutos<input id="watchMinutes" type="number" min="15" max="10080" value="60" required></label><button>Monitorar com confirmação</button></form><div id="priceWatches"></div><form id="manualOffer" class="form"><label>Produto<input id="offerProduct" required></label><label>Loja<input id="offerSource" required></label><label>URL HTTPS<input id="offerUrl" type="url" required></label><label>Preço (R$)<input id="offerPrice" inputmode="decimal" required></label><button>Registrar oferta observada</button></form><div id="observedPrices"></div>');
 el("priceWatchForm").onsubmit=e=>{e.preventDefault();action(async()=>{if(confirm("Monitorar o nome público do produto no fornecedor configurado?"))await api("market",{confirm:true,product:el("watchProduct").value,maxCents:amount(el("watchPrice").value),minutes:Number(el("watchMinutes").value),paused:false});});};
 el("manualOffer").onsubmit=e=>{e.preventDefault();action(async()=>{if(confirm("Registrar esta oferta informada por você?"))await api("market",{action:"offer",confirm:true,product:el("offerProduct").value,source:el("offerSource").value,url:el("offerUrl").value,cents:amount(el("offerPrice").value)});});};
 section("intel-alerts","Preferências de notificações",'<form id="notificationForm" class="form"><label><input id="notificationEnabled" type="checkbox">Ativar avisos locais</label><label>Horário preferido (0–23)<input id="notificationHour" type="number" min="0" max="23" value="9"></label><label>Limite diário<input id="notificationLimit" type="number" min="1" max="100" value="10"></label><button>Salvar preferências</button><button type="button" id="notificationPermission">Permitir avisos do navegador</button></form>');
 el("notificationPermission").onclick=async()=>{
   if(!("Notification" in window)){status.textContent="Avisos do navegador indisponíveis neste ambiente.";return;}
   const permission=await Notification.requestPermission();status.textContent=permission==="granted"?"Avisos locais autorizados.":"O navegador manteve os avisos desativados.";
 };
 el("notificationForm").onsubmit=e=>{e.preventDefault();action(async()=>{await api("domain",{action:"notifications",confirm:true,enabled:el("notificationEnabled").checked,hour:Number(el("notificationHour").value),maxDaily:Number(el("notificationLimit").value)});});};
 section("intel-agents","Recomendações e revisão",'<div id="recommendationDecisions"></div><div id="transferDecisions"></div>');
 function button(label,fn){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>action(fn);return b;}
 function render(v){
   latest=v;
   if(!notificationLoaded&&v.notificationPrefs){el("notificationEnabled").checked=v.notificationPrefs.enabled;el("notificationHour").value=v.notificationPrefs.hour;el("notificationLimit").value=v.notificationPrefs.maxDaily;notificationLoaded=true;}
   if(v.notificationPrefs?.enabled&&"Notification" in window&&Notification.permission==="granted"&&(v.notifications||[]).some(n=>!n.sent)){
     api("notifications/claim",{}).then(result=>{for(const notification of result.notifications)new Notification("Finan-as",{body:"Há um aviso financeiro disponível no aplicativo.",tag:notification.id});}).catch(error=>{status.textContent=error.message;});
   }
   if(!ai.contains(document.activeElement)){el("aiProvider").value=v.ai.provider;el("aiModel").value=v.ai.model;el("aiLimit").value=v.ai.dailyLimit;el("aiEnabled").checked=v.ai.enabled;}
   el("assistantUseAI").disabled=!v.ai.enabled;
   if(!dirty.has("householdForm")&&!el("householdForm").contains(document.activeElement)){el("householdRows").replaceChildren();for(const p of v.household)row("householdRows",{name:p.name,income:fmtNum(p.income/100),essential:fmtNum(p.essential/100)},familyDefs);}
   if(!dirty.has("debtsForm")&&!el("debtsForm").contains(document.activeElement)){el("debtRows").replaceChildren();for(const d of v.debts)row("debtRows",{name:d.name,balance:fmtNum(d.balance/100),minimum:fmtNum(d.minimum/100),rate:d.monthlyRate*100},debtDefs);el("debtBudget").value=fmtNum(v.debtBudget/100);}
   el("reportScheduleList").replaceChildren();
   for(const schedule of v.reportSchedules){const p=document.createElement("p");p.textContent=({week:"Semanal",month:"Mensal",year:"Anual"}[schedule.period])+" · próxima execução "+schedule.nextRun;p.append(button("Excluir agenda",async()=>{if(confirm("Excluir esta agenda?"))await api("report-schedule",{action:"delete",id:schedule.id,confirm:true});}));el("reportScheduleList").append(p);}
   el("reportArchiveList").replaceChildren();
   for(const report of v.reportArchive){const p=document.createElement("p");p.textContent="Relatório "+report.created;p.append(button("Baixar HTML / imprimir PDF",async()=>window.finanDownload("archive-report?id="+encodeURIComponent(report.id),"relatorio.html")));el("reportArchiveList").append(p);}
   el("priceWatches").replaceChildren();
   for(const w of v.priceWatches){const p=document.createElement("p");p.textContent=w.product+" · alvo "+BRL.format(w.maxCents/100);p.append(button("Excluir monitoramento",async()=>{if(confirm("Excluir monitoramento?"))await api("market",{action:"delete",id:w.id,confirm:true});}));el("priceWatches").append(p);}
   el("observedPrices").replaceChildren();
   for(const p of v.priceHistory.slice(-30).reverse()){const row=document.createElement("p");row.textContent=p.product+" · "+p.source+" · "+BRL.format(p.cents/100)+" · "+p.date;el("observedPrices").append(row);}
   el("recommendationDecisions").replaceChildren();
   const job=v.jobs.filter(j=>j.agent===5&&j.status==="concluído").at(-1);
   for(const r of job?.output?.recommendations||[]){
     const p=document.createElement("p");p.textContent=r.description+" · potencial mensal "+BRL.format(r.potentialMonthly/100);
     for(const approved of [true,false])p.append(button(approved?"Aprovar sugestão":"Rejeitar neste contexto",async()=>{await api("feedback",{reference:r.id,approved,context:r.context});await api("run",{agent:5,month:selMonth});}));
     p.append(button("Proteger categoria",async()=>{if(confirm("Proteger "+r.category+" das próximas sugestões de redução?")){await api("learning",{action:"record",key:"protected:"+r.category,value:true,confirm:true});await api("run",{agent:5,month:selMonth});}}));
     p.append(button("Simular redução",async()=>{const raw=prompt("Percentual de redução de 0 a 100","10");if(raw===null)return;const result=await api("simulate",{kind:"savings",input:{monthly:r.baseline,percent:Number(raw.replace(",","."))}});status.textContent="Economia simulada de "+BRL.format(result.monthlySaving/100)+" por mês e "+BRL.format(result.annualSaving/100)+" por ano.";status.scrollIntoView({block:"nearest"});}));
     p.append(button("Criar plano de redução",async()=>{const percent=prompt("Redução mensal pretendida (%)","10");if(percent===null)return;if(confirm("Guardar um plano para reduzir o total desta categoria no mês selecionado, sem alterar lançamentos?"))await api("domain",{action:"savings-plan",confirm:true,category:r.category,month:selMonth,percent:Number(percent.replace(",","."))});}));
     p.append(button("Registrar resultado observado",async()=>{const month=prompt("Mês fechado do resultado (AAAA-MM)");if(!month)return;const actual=prompt("Despesa real no período (R$)");if(actual===null)return;if(confirm("Todos os dados do período foram importados? A variação observada não comprova causalidade."))await api("savings/outcome",{confirm:true,complete:true,reference:r.id,baselineMonth:Number(r.context),month:Number(month.slice(0,4))*12+Number(month.slice(5,7))-1,actual:amount(actual)});}));
     el("recommendationDecisions").append(p);
   }
   el("transferDecisions").replaceChildren();
   const audit=v.jobs.filter(j=>j.agent===4&&j.status==="concluído").at(-1);
   for(const item of [...(audit?.output?.anomalies||[]).map(a=>({reference:a.reference,text:a.description})),...(audit?.output?.duplicateReviews||[]).map(d=>({reference:d.reference,text:"Possível duplicidade de "+d.ids.length+" registros"}))]){
     const p=document.createElement("p");p.textContent=item.text;
     p.append(button("Marcar como esperado neste período",async()=>{await api("feedback",{reference:item.reference,approved:false,agent:4,context:String(audit.month??selMonth)});await api("run",{agent:4,month:audit.month??selMonth});}));el("transferDecisions").append(p);
   }
   for(const transfer of audit?.output?.transfers||[]){
     const p=document.createElement("p");p.textContent="Possível transferência própria · "+BRL.format(transfer.cents/100);
     p.append(button("Confirmar como transferência própria",async()=>{if(confirm("Excluir este par dos totais de receitas e despesas, preservando os registros?"))await api("domain",{action:"audit-transfer",confirm:true,rev:v.rev,ids:transfer.ids});}));el("transferDecisions").append(p);
   }
 }
 section("intel-overview","Mapeamento de importação",'<form id="mappingForm" class="form"><label>Prefixo do arquivo<input id="mappingPrefix" required></label><label>Coluna da data (começa em 1)<input id="mappingDate" type="number" min="1" max="100" required value="1"></label><label>Coluna da descrição<input id="mappingDescription" type="number" min="1" max="100" required value="2"></label><label>Coluna do valor<input id="mappingAmount" type="number" min="1" max="100" required value="3"></label><label><input id="mappingHeader" type="checkbox" checked>Primeira linha é cabeçalho</label><label><input id="mappingInvert" type="checkbox">Inverter sinal dos valores</label><label>Amostra para validar<textarea id="mappingSample" required rows="4"></textarea></label><button>Testar e salvar com confirmação</button></form><p id="mappingPreview" role="status"></p>');
 el("mappingForm").onsubmit=e=>{e.preventDefault();action(async()=>{
   const input={confirm:true,prefix:el("mappingPrefix").value,columns:{date:Number(el("mappingDate").value)-1,description:Number(el("mappingDescription").value)-1,amount:Number(el("mappingAmount").value)-1},skipHeader:el("mappingHeader").checked,invert:el("mappingInvert").checked,sample:el("mappingSample").value};
   const preview=await api("import-mapping",{...input,preview:true});el("mappingPreview").textContent=preview.count+" lançamentos reconhecidos. "+preview.preview.map(i=>i.date+" "+i.description+" "+BRL.format(i.cents/100)).join(" · ");
   if(confirm("Salvar este mapeamento validado para as próximas importações?"))await api("import-mapping",input);
 });};
 section("intel-agents","Conciliação de saldo e fatura",'<form id="balanceForm" class="form"><label>Nome exato do arquivo OFX<input id="balanceFile" required></label><label>Data inicial<input id="balanceStart" type="date" required></label><label>Data final<input id="balanceEnd" type="date" required></label><label>Saldo inicial (R$)<input id="balanceOpening" inputmode="decimal" required></label><label>Saldo final (R$)<input id="balanceClosing" inputmode="decimal" required></label><label><input id="balanceComplete" type="checkbox">Cobertura completa conferida</label><button>Registrar conferência</button></form><form id="invoiceForm" class="form"><label>Nome exato do arquivo da fatura<input id="invoiceFile" required></label><label>Total de compras e créditos esperado (R$)<input id="invoiceTotal" inputmode="decimal" required></label><button>Conferir fatura no mês selecionado</button></form>');
 el("balanceForm").onsubmit=e=>{e.preventDefault();action(async()=>{await api("domain",{action:"balance",confirm:true,file:el("balanceFile").value,start:el("balanceStart").value,end:el("balanceEnd").value,opening:amount(el("balanceOpening").value),closing:amount(el("balanceClosing").value),complete:el("balanceComplete").checked});await api("run",{agent:4,month:selMonth});});};
 el("invoiceForm").onsubmit=e=>{e.preventDefault();action(async()=>{await api("domain",{action:"invoice",confirm:true,file:el("invoiceFile").value,month:selMonth,cents:amount(el("invoiceTotal").value)});await api("run",{agent:4,month:selMonth});});};
 section("intel-overview","Agendas de relatórios",'<form id="reportScheduleForm" class="form"><label>Periodicidade<select id="reportSchedulePeriod"><option value="week">Semanal</option><option value="month">Mensal</option><option value="year">Anual</option></select></label><label>Categoria opcional<input id="reportScheduleCategory"></label><button>Ativar agenda local</button></form><div id="reportScheduleList"></div><div id="reportArchiveList"></div>');
 el("reportScheduleForm").onsubmit=e=>{e.preventDefault();action(async()=>{if(confirm("Gerar relatórios automaticamente no cofre privado, sem envio externo?"))await api("report-schedule",{confirm:true,period:el("reportSchedulePeriod").value,category:el("reportScheduleCategory").value});});};
 section("intel-overview","Conferência de períodos",'<p>Confirme a cobertura completa somente após conferir todos os extratos e lançamentos do período.</p><form id="closePeriodForm" class="form"><label>Mês fechado<input id="closePeriodMonth" type="month" required></label><label><input id="closePeriodComplete" type="checkbox" required>Todos os registros foram conferidos</label><button>Registrar período fechado</button></form>');
 el("closePeriodForm").onsubmit=e=>{e.preventDefault();action(async()=>{const month=el("closePeriodMonth").value;if(confirm("Registrar a cobertura completa deste período?"))await api("domain",{action:"close-period",confirm:true,complete:el("closePeriodComplete").checked,month:Number(month.slice(0,4))*12+Number(month.slice(5,7))-1});});};
 section("intel-overview","Comparação do custo total de compra",'<p>Informe custos confirmados de cada oferta. O consumo energético é uma hipótese para o período escolhido.</p><form id="ownershipForm"><div id="ownershipRows"></div><button type="button" id="ownershipAdd">Adicionar oferta</button><button>Comparar custos locais</button></form><div id="ownershipResult" role="status"></div>');
 const ownershipDefs=[["name","Oferta / loja","text"],["cents","Preço (R$)"],["shipping","Frete (R$)"],["fees","Taxas (R$)"],["monthlyKwh","Consumo mensal (kWh)"],["tariff","Tarifa (R$/kWh)"],["months","Meses"]];
 function addOwnership(){if(el("ownershipRows").children.length<20)row("ownershipRows",{},ownershipDefs);}
 el("ownershipAdd").onclick=addOwnership;addOwnership();addOwnership();
 el("ownershipForm").onsubmit=e=>{e.preventDefault();action(async()=>{
   const input=rows("ownershipRows").map(r=>({name:r.name,cents:amount(r.cents),shipping:amount(r.shipping),fees:amount(r.fees),monthlyKwh:Number(r.monthlyKwh.replace(",",".")),tariffCents:amount(r.tariff),months:Number(r.months)}));
   const compared=await api("simulate",{kind:"prices",input});el("ownershipResult").replaceChildren();
   for(const offer of compared){const p=document.createElement("p");p.textContent=offer.name+" · custo total "+BRL.format(offer.total/100);el("ownershipResult").append(p);}
 });};
 section("intel-learning","Parâmetros de calibração",'<form id="calibrationSettings" class="form"><label>Amostra mínima<input id="calibrationSamples" type="number" min="6" max="60" value="6" required></label><label>Ajuste máximo em reais<input id="calibrationLimit" inputmode="decimal" value="500,00" required></label><button>Salvar limites de aprendizagem</button></form>');
 el("calibrationSettings").onsubmit=e=>{e.preventDefault();action(async()=>{await api("learning",{action:"settings",minimumSamples:Number(el("calibrationSamples").value),adjustmentLimit:amount(el("calibrationLimit").value)});});};
 window.addEventListener("finan:status",event=>render(event.detail));
})();
