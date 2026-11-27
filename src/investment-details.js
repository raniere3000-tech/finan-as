(function(){
 const panel=document.createElement("section");panel.className="panel";
 panel.innerHTML='<header><h2>Liquidez e vencimento</h2></header><p>Preencha os dados declarados do investimento para acompanhar prazos e alertas.</p><form id="investmentDetails" class="form"><label>Investimento<select id="investmentDetailId"></select></label><label>Vencimento opcional<input id="investmentMaturity" type="date"></label><label>Prazo de liquidez em dias<input id="investmentLiquidity" type="number" min="0" max="36500" step="1"></label><label>Risco declarado<select id="investmentRisk"><option value="">Não informado</option><option value="baixo">Baixo</option><option value="medio">Médio</option><option value="alto">Alto</option></select></label><button>Salvar dados declarados</button></form><p id="investmentDetailStatus" role="status"></p>';
 document.getElementById("v-invest").append(panel);
 const el=id=>document.getElementById(id);
 function load(){
  const item=(state.invest||[]).find(i=>i.id===el("investmentDetailId").value);
  el("investmentMaturity").value=item?.maturity||"";el("investmentLiquidity").value=item?.liquidityDays??"";el("investmentRisk").value=item?.declaredRisk||"";
 }
 function update(){
  const selected=el("investmentDetailId").value;
  el("investmentDetailId").replaceChildren();
  for(const item of state.invest||[]){const option=document.createElement("option");option.value=item.id;option.textContent=item.nome;el("investmentDetailId").append(option);}
  if((state.invest||[]).some(i=>i.id===selected))el("investmentDetailId").value=selected;
  load();
 }
 el("investmentDetailId").onchange=load;
 el("investmentDetails").onsubmit=event=>{
  event.preventDefault();const item=(state.invest||[]).find(i=>i.id===el("investmentDetailId").value);
  if(!item){el("investmentDetailStatus").textContent="Cadastre um investimento primeiro.";return;}
  const liquidity=el("investmentLiquidity").value;
  if(liquidity!==""&&(!Number.isInteger(Number(liquidity))||Number(liquidity)<0)){el("investmentDetailStatus").textContent="Confira o prazo de liquidez.";return;}
  if(!confirm("Salvar os dados declarados deste investimento?"))return;
  item.maturity=el("investmentMaturity").value||null;item.liquidityDays=liquidity===""?null:Number(liquidity);item.declaredRisk=el("investmentRisk").value||null;
  save();el("investmentDetailStatus").textContent="Dados salvos. Atualize a cópia no servidor para gerar os alertas.";
 };
 const original=window.render;window.render=function(){original();if(tab==="invest")update();};
 update();
})();
