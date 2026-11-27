(function(){
  const host=document.getElementById("finanTools");
  const panel=document.createElement("section");panel.className="panel";
  panel.innerHTML='<header><h3>Simuladores</h3></header><p>Informe suas hipóteses. Simular não altera lançamentos, investimentos ou orçamento.</p><label>Simulação<select id="simulationKind"><option value="compound">Juros compostos e inflação</option><option value="debt">Quitação de dívidas</option><option value="purchase">À vista ou parcelado</option><option value="budget">Cenário de orçamento</option><option value="variableTax">Tributos mensais de ações, ETF e FII</option><option value="investmentTax">Tributos de renda fixa brasileira</option><option value="investmentReturn">Rentabilidade nominal, real e benchmark</option></select></label><form id="simulationForm"><div id="simulationFields" class="form"></div><div id="simulationDebts"></div><button id="simulationAddDebt" type="button" hidden>Adicionar dívida</button><button type="submit">Calcular simulação</button></form><pre id="simulationResult" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>';
  host.append(panel);
  const el=id=>document.getElementById(id);
  const fields={
    variableTax:[["kind","Ativo","variableAsset"],["sales","Vendas mensais totais (R$)","money"],["cost","Custo médio das posições vendidas (R$)","money"],["fees","Corretagens e emolumentos (R$)","money"],["lossCarry","Prejuízo compensável da mesma modalidade (R$)","money"],["withheld","IR retido informado (R$)","money"],["dayTrade","Day trade?","boolean"],["asOf","Data de referência","date"]],
    investmentTax:[["kind","Produto","asset"],["principal","Principal (R$)","money"],["gross","Valor bruto no resgate (R$)","money"],["days","Dias entre liquidações","integer"],["fees","Taxas totais (R$)","money"],["asOf","Data de referência da regra","date"]],
    investmentReturn:[["before","Patrimônio inicial (R$)","money"],["after","Patrimônio final (R$)","money"],["deposits","Aportes (R$)","money"],["withdrawals","Resgates (R$)","money"],["inflation","Inflação acumulada (%)","signedRate"],["benchmark","Benchmark no período (%)","signedRate"]],
    compound:[["principal","Valor inicial (R$)","money"],["contribution","Aporte mensal (R$)","money"],["months","Prazo em meses","integer"],["monthlyRate","Rendimento mensal (%)","rate"],["monthlyInflation","Inflação mensal (%)","rate"]],
    purchase:[["cash","Preço à vista (R$)","money"],["count","Número de parcelas","integer"],["installment","Valor de cada parcela (R$)","money"],["shipping","Frete (R$)","money"],["fees","Taxas (R$)","money"],["monthlyRate","Taxa mensal de comparação (%)","rate"]],
    budget:[["income","Renda do cenário (R$)","money"],["essentials","Despesas essenciais (R$)","money"],["wishes","Desejos (R$)","money"],["savings","Poupança e dívidas (R$)","money"],["days","Dias do período","integer"]],
    debt:[["budget","Pagamento mensal disponível (R$)","money"]]
  };
  function field(def){
    const [name,title,type]=def,label=document.createElement("label"),input=document.createElement(["asset","variableAsset","boolean"].includes(type)?"select":"input");
    label.textContent=title;input.dataset.name=name;input.dataset.type=type;input.required=true;
    if(["asset","variableAsset","boolean"].includes(type)){for(const name of type==="asset"?["CDB","TESOURO","LCI","LCA"]:type==="variableAsset"?["ACAO","ETF","FII"]:["Não","Sim"]){const option=document.createElement("option");option.value=name;option.textContent=name;input.append(option);}}
    else input.type=type==="date"?"date":type==="money"?"text":"number";
    if(type==="date")input.value=isoD(new Date());input.inputMode=type==="integer"?"numeric":"decimal";
    if(type==="money")input.placeholder="0,00";else {input.min=type==="signedRate"?"-99":"0";input.step=type==="integer"?"1":"0.01";}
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
    for(const input of root.querySelectorAll("input,select")){
      const type=input.dataset.type;
      if(type==="boolean"){out[input.dataset.name]=input.value==="Sim";continue;}
      if(["asset","variableAsset","date"].includes(type)){out[input.dataset.name]=input.value;continue;}
      const number=type==="money"?parseValue(input.value,false):Number(input.value);
      out[input.dataset.name]=type==="money"?Math.round(number*100):["rate","signedRate"].includes(type)?number/100:number;
    }
    return out;
  }
  function describe(result){
    const names={principal:"Principal",gross:"Valor bruto",gain:"Ganho",irRate:"Alíquota de IR",iof:"IOF estimado",ir:"IR estimado",fees:"Taxas",net:"Valor líquido",netGain:"Ganho líquido",verified:"Regra verificada em",sources:"Fontes",coverage:"Cobertura do cálculo",nominal:"Rentabilidade nominal",real:"Rentabilidade real",benchmarkDifference:"Diferença para o benchmark",sales:"Vendas",exempt:"Isenção aplicável",taxable:"Base tributável",lossCarry:"Prejuízo para próximos períodos",months:"Meses",invested:"Total aportado",total:"Valor final",interest:"Juros",realValue:"Valor em poder de compra inicial",assumptions:"Hipóteses",method:"Método",remaining:"Saldo restante",complete:"Quitação concluída",totalPaid:"Total pago",cash:"À vista",presentValue:"Valor presente das parcelas",difference:"Diferença nominal",income:"Renda",dailyLimit:"Disponível por dia",zeroBased:"Orçamento base zero",targets:"Referência 50/30/20",essentials:"Necessidades",wishes:"Desejos",savings:"Poupança e dívidas",snowball:"Menor saldo primeiro",avalanche:"Maior taxa primeiro"};
    const counts=new Set(["months","days"]);
    const rates=new Set(["irRate","nominal","real","benchmarkDifference"]);
    return Object.entries(result).filter(([key])=>key!=="timeline").map(([key,value])=>{
      let text;
      if(typeof value==="number")text=counts.has(key)?String(value):rates.has(key)?(value*100).toLocaleString("pt-BR")+"%":BRL.format(value/100);
      else if(typeof value==="boolean")text=value?"Sim":"Não";
      else if(value&&typeof value==="object")text="\n"+describe(value);
      else text=value===null?"Dados ausentes":String(value);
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
