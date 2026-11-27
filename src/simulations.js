(function(){
  const host=document.getElementById("finanTools");
  const panel=document.createElement("section");panel.className="panel";
  panel.innerHTML='<header><h3>Simuladores</h3></header><p>Informe suas hipóteses. Simular não altera lançamentos, investimentos ou orçamento.</p><label>Simulação<select id="simulationKind"><option value="compound">Juros compostos e inflação</option><option value="debt">Quitação de dívidas</option><option value="purchase">À vista ou parcelado</option><option value="budget">Cenário de orçamento</option></select></label><form id="simulationForm"><div id="simulationFields" class="form"></div><div id="simulationDebts"></div><button id="simulationAddDebt" type="button" hidden>Adicionar dívida</button><button type="submit">Calcular simulação</button></form><pre id="simulationResult" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>';
  host.append(panel);
  const el=id=>document.getElementById(id);
  const fields={
    compound:[["principal","Valor inicial (R$)","money"],["contribution","Aporte mensal (R$)","money"],["months","Prazo em meses","integer"],["monthlyRate","Rendimento mensal (%)","rate"],["monthlyInflation","Inflação mensal (%)","rate"]],
    purchase:[["cash","Preço à vista (R$)","money"],["count","Número de parcelas","integer"],["installment","Valor de cada parcela (R$)","money"],["shipping","Frete (R$)","money"],["fees","Taxas (R$)","money"],["monthlyRate","Taxa mensal de comparação (%)","rate"]],
    budget:[["income","Renda do cenário (R$)","money"],["essentials","Despesas essenciais (R$)","money"],["wishes","Desejos (R$)","money"],["savings","Poupança e dívidas (R$)","money"],["days","Dias do período","integer"]],
    debt:[["budget","Pagamento mensal disponível (R$)","money"]]
  };
  function field(def){
    const [name,title,type]=def,label=document.createElement("label"),input=document.createElement("input");
    label.textContent=title;input.dataset.name=name;input.dataset.type=type;input.required=true;
    input.type=type==="money"?"text":"number";input.inputMode=type==="integer"?"numeric":"decimal";
    if(type==="money")input.placeholder="0,00";else {input.min="0";input.step=type==="integer"?"1":"0.01";}
    label.append(input);return label;
  }
  function addDebt(){
    if(el("simulationDebts").children.length>=20)return;
    const row=document.createElement("fieldset");row.className="form";
    const legend=document.createElement("legend");legend.textContent="Dívida";
    row.append(legend,field(["balance","Saldo devedor (R$)","money"]),field(["monthlyRate","Juros mensais (%)","rate"]),field(["minimum","Pagamento mínimo (R$)","money"]));
    const remove=document.createElement("button");remove.type="button";remove.textContent="Remover dívida";remove.onclick=()=>row.remove();row.append(remove);
    el("simulationDebts").append(row);
  }
  function render(){
    const kind=el("simulationKind").value;el("simulationFields").replaceChildren(...fields[kind].map(field));
    el("simulationDebts").replaceChildren();el("simulationAddDebt").hidden=kind!=="debt";
    if(kind==="debt"){addDebt();addDebt();}
    el("simulationResult").textContent="";
  }
  function values(root){
    const out={};
    for(const input of root.querySelectorAll("input")){
      const type=input.dataset.type;
      const number=type==="money"?parseValue(input.value,false):Number(input.value);
      out[input.dataset.name]=type==="money"?Math.round(number*100):type==="rate"?number/100:number;
    }
    return out;
  }
  function describe(result){
    const names={months:"Meses",invested:"Total aportado",total:"Valor final",interest:"Juros",realValue:"Valor em poder de compra inicial",assumptions:"Hipóteses",method:"Método",remaining:"Saldo restante",complete:"Quitação concluída",totalPaid:"Total pago",cash:"À vista",presentValue:"Valor presente das parcelas",difference:"Diferença nominal",income:"Renda",dailyLimit:"Disponível por dia",zeroBased:"Orçamento base zero",targets:"Referência 50/30/20",essentials:"Necessidades",wishes:"Desejos",savings:"Poupança e dívidas",snowball:"Menor saldo primeiro",avalanche:"Maior taxa primeiro"};
    const counts=new Set(["months"]);
    return Object.entries(result).filter(([key])=>key!=="timeline").map(([key,value])=>{
      let text;
      if(typeof value==="number")text=counts.has(key)?String(value):BRL.format(value/100);
      else if(typeof value==="boolean")text=value?"Sim":"Não";
      else if(value&&typeof value==="object")text="\n"+describe(value);
      else text=String(value);
      return (names[key]||key)+" · "+text;
    }).join("\n");
  }
  el("simulationKind").onchange=render;el("simulationAddDebt").onclick=addDebt;
  el("simulationForm").onsubmit=async event=>{
    event.preventDefault();
    const kind=el("simulationKind").value,input=values(el("simulationFields"));
    if(kind==="debt")input.debts=[...el("simulationDebts").children].map((row,index)=>({...values(row),name:"Dívida "+(index+1)}));
    try{const result=await window.finanAPI("simulate",{kind,input});el("simulationResult").textContent=describe(result);}
    catch(error){el("simulationResult").textContent=error.message;}
  };
  render();
})();
