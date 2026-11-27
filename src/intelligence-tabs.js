(function(){
 const tools=document.getElementById("finanTools");
 const tabs=document.createElement("nav");tabs.className="row";tabs.setAttribute("aria-label","Áreas da inteligência");
 const names={overview:"Visão geral",agents:"Agentes",alerts:"Alertas",learning:"Aprendizagem"};
 const panels={};
 for(const [key,name] of Object.entries(names)){
  const panel=document.createElement("div");panel.id="intel-"+key;panels[key]=panel;
  const button=document.createElement("button");button.type="button";button.textContent=name;button.dataset.intel=key;button.onclick=()=>select(key);tabs.append(button);
 }
 const headings={"Relatórios":"overview","Aprendizagem":"learning","Resultados":"agents","Automação e servidor":"overview","Alertas":"alerts","Lembretes pessoais":"alerts","Agentes personalizados":"agents","Previsões e resultados":"overview","Tarefas em andamento":"agents","Fontes da aprendizagem":"learning"};
 let current="overview";
 for(const child of [...tools.children]){
  if(child.tagName==="H3")current=headings[child.textContent]||"overview";
  const target=child.id==="finanAgents"?"agents":child.querySelector("#simulationForm")?"overview":current;
  panels[target].append(child);
 }
 tools.append(...Object.values(panels));tools.before(tabs);
 function select(key){
  for(const [name,panel] of Object.entries(panels))panel.hidden=name!==key;
  for(const button of tabs.children)button.setAttribute("aria-pressed",String(button.dataset.intel===key));
 }
 window.finanSelectIntel=select;
 function report(){
  document.getElementById("finanOpen").click();select("overview");
  document.getElementById("reportPeriod").scrollIntoView({block:"center"});
 }
 document.getElementById("moreReports").onclick=report;
 for(const button of document.querySelectorAll("nav.tabs button"))if(button.textContent==="Relatórios")button.onclick=report;
 const agents=document.createElement("button");agents.type="button";agents.textContent="Agentes";agents.onclick=()=>{document.getElementById("finanOpen").click();select("agents");};document.querySelector("nav.tabs .wrap").append(agents);
 tabs.hidden=tools.hidden;
 new MutationObserver(()=>{tabs.hidden=tools.hidden;}).observe(tools,{attributes:true,attributeFilter:["hidden"]});
 select("overview");
})();
