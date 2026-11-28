(function(){
  const el=id=>document.getElementById(id);
  const finance=["cartoes","orcamento","invest","analise","compartilhamentos"];
  const style=document.createElement("style");
  style.textContent=`
    #primaryNav{position:fixed;bottom:0;left:0;right:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));padding:8px 4px calc(8px + env(safe-area-inset-bottom));background:var(--nav);border-top:1px solid var(--nav);z-index:30;gap:2px}
    #primaryNav button{color:var(--nav-ink);padding:12px 2px;min-width:0;justify-content:center;font-size:.78rem}
    #primaryNav button[aria-current=page]{background:var(--nav-active);color:var(--nav-active-ink)}
    #primaryNav .add{background:var(--accent);color:white}
    #financeNav{display:flex;gap:6px;flex-wrap:wrap}
    #assistantDialog{border:1px solid var(--line);border-radius:18px;background:var(--surface);color:var(--ink);width:min(480px,calc(100vw - 32px));max-height:80vh;padding:20px}
    #assistantDialog::backdrop{background:#0006}
    #assistantHistory{max-height:45vh;overflow:auto;overflow-wrap:anywhere}
    #assistantDialog form{display:grid;gap:12px}
    #assistantDialog input:not([type=checkbox]){width:100%;box-sizing:border-box}
    #finanPanel pre{max-width:100%;font-size:.82rem}
    #learningSources{display:flex;flex-wrap:wrap;gap:14px}
    main.wrap{padding-bottom:160px}
    @media(max-width:899px){nav.tabs{display:none!important}#finanOpen{display:none}#finanPanel,#morePanel{min-width:0}}
    @media(min-width:900px){body{padding-left:190px}nav.tabs{position:fixed;left:0;top:0;bottom:0;width:180px;border-right:1px solid var(--line);z-index:20}nav.tabs .wrap{display:flex;flex-direction:column;padding:25px 10px;gap:8px}nav.tabs button{text-align:left}#primaryNav{display:none}#finanOpen{display:inline-flex}}
  `;
  document.head.append(style);
  const nav=document.createElement("nav");nav.id="primaryNav";nav.setAttribute("aria-label","Navegação principal");
  const routes=[["Início","resumo"],["Finanças","cartoes"],["+ Lançar","lancamentos"],["Inteligência","inteligencia"],["Mais","mais"]];
  for(const [label,route] of routes){
    const b=document.createElement("button");b.textContent=label;b.type="button";b.dataset.route=route;if(route==="lancamentos")b.className="add";b.onclick=()=>navigate(route);nav.append(b);
  }
  document.body.append(nav);
  const sub=document.createElement("nav");sub.id="financeNav";sub.setAttribute("aria-label","Finanças");
  for(const [route,label] of [["cartoes","Cartões"],["orcamento","Orçamento"],["invest","Investimentos e metas"],["analise","Análise"],["compartilhamentos","Compartilhamentos"]]){
    const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>navigate(route);sub.append(b);
  }
  el("monthbar").after(sub);
  const more=document.createElement("section");more.id="morePanel";more.className="panel";more.hidden=true;
  more.innerHTML='<header><h2>Mais</h2></header><div class="row"><button id="moreData">Dados e cadastros</button><button id="moreServer">Drive e servidor Termux</button><button id="moreReports">Relatórios</button></div><p>Open Finance desativado. Voz e foto indisponíveis nesta versão.</p>';
  document.querySelector("main").append(more);
  el("moreData").onclick=()=>navigate("dados");
  el("moreServer").onclick=()=>navigate("inteligencia");
  el("moreReports").onclick=()=>{navigate("inteligencia");el("finanTools").scrollIntoView();};
  for(const [label,route] of [["Compartilhamentos","compartilhamentos"],["Inteligência","inteligencia"],["Relatórios","inteligencia"],["Configurações","dados"]]){
    const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>navigate(route);document.querySelector("nav.tabs .wrap").append(b);
  }
  let special=null;
  function update(){
    sub.hidden=!finance.includes(tab)||!!special;
    el("finanPanel").hidden=special!=="inteligencia";
    more.hidden=special!=="mais";
    for(const b of nav.querySelectorAll("button")){
      const route=special||tab;
      const selected=route===b.dataset.route||(finance.includes(route)&&b.dataset.route==="cartoes")||(route==="dados"&&b.dataset.route==="mais");
      if(selected)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
    }
    if(special)for(const view of document.querySelectorAll(".view"))view.hidden=true;
  }
  const original=window.render;
  window.render=function(){original();update();};
  function navigate(route){
    closeCoverNow();
    special=["inteligencia","mais"].includes(route)?route:null;
    if(special){history.pushState(null,"","#"+route);update();}
    else {go(route,true);update();if(route==="lancamentos")lFocoNovo();}
  }
  window.finanNavigate=navigate;
  el("finanOpen").onclick=()=>navigate("inteligencia");
  el("finanClose").onclick=()=>navigate("resumo");
  window.addEventListener("hashchange",()=>{const route=location.hash.slice(1);special=["inteligencia","mais"].includes(route)?route:null;update();});
  window.addEventListener("popstate",()=>{special=["inteligencia","mais"].includes(location.hash.slice(1))?location.hash.slice(1):null;if(!special&&["resumo",...finance,"lancamentos","dados"].includes(location.hash.slice(1)))go(location.hash.slice(1));update();});
  if(["inteligencia","mais"].includes(location.hash.slice(1)))special=location.hash.slice(1);
  update();
})();
