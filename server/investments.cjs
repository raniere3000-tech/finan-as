const sources={
  ir:"https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026",
  exempt:"https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/preenchimento/manual-mir/rendimentos/rendimentos-do-capital",
  iof:"https://www.gov.br/investidor/pt-br/educacional/publicacoes-educacionais/livros-cvm/livro-top-planejamento-financeiro-pessoal/"
};
const iofRates=[100,96,93,90,86,83,80,76,73,70,66,63,60,56,53,50,46,43,40,36,33,30,26,23,20,16,13,10,6,3,0];
function cents(value,label){
  if(!Number.isSafeInteger(value)||value<0||value>1e13)throw Error(label+" deve usar centavos inteiros.");
  return value;
}
function fixedIncome(input){
  const principal=cents(input.principal,"Principal"),gross=cents(input.gross,"Valor bruto");
  if(!Number.isInteger(input.days)||input.days<1||input.days>36500)throw Error("Informe o prazo entre liquidações em dias.");
  if(!["CDB","TESOURO","LCI","LCA"].includes(input.kind))throw Error("Escolha CDB, Tesouro, LCI ou LCA.");
  if(!/^2026-\d{2}-\d{2}$/.test(input.asOf||"")||!require("./calendar.cjs").validDate(input.asOf))throw Error("A tabela verificada cobre o ano de 2026. Atualize a regra para outro ano.");
  const gain=Math.max(0,gross-principal),exempt=["LCI","LCA"].includes(input.kind);
  const rate=exempt?0:input.days<=180?0.225:input.days<=360?0.20:input.days<=720?0.175:0.15;
  const iof=exempt||input.days>=30?0:Math.min(Math.round(gain*iofRates[input.days]/100),Math.round(gross*input.days/100));
  const ir=Math.round((gain-iof)*rate);
  const fees=cents(input.fees||0,"Taxas");
  return {principal,gross,gain,days:input.days,irRate:rate,iof,ir,fees,net:gross-iof-ir-fees,
    netGain:gross-principal-iof-ir-fees,verified:"2026-11-27",sources,
    coverage:"Pessoa física residente, renda fixa doméstica sem cupons intermediários. Prazos entre liquidações. Taxas de custódia e administração devem ser informadas. Estimativa para conferência com o informe da instituição."};
}
function returns(input){
  const before=cents(input.before,"Patrimônio inicial"),after=cents(input.after,"Patrimônio final");
  const deposits=cents(input.deposits||0,"Aportes"),withdrawals=cents(input.withdrawals||0,"Resgates");
  if(!Number.isFinite(input.inflation)||input.inflation<=-1||input.inflation>10)throw Error("Informe a inflação acumulada no período.");
  const gain=after-before-deposits+withdrawals;
  const nominal=before>0?gain/before:null;
  return {gain,nominal,real:nominal===null?null:(1+nominal)/(1+input.inflation)-1,
    benchmarkDifference:nominal!==null&&Number.isFinite(input.benchmark)?nominal-input.benchmark:null,
    coverage:"Retorno simples ajustado pelos fluxos informados. Aportes durante o período exigem datas para rentabilidade ponderada."};
}
function variableIncome(input){
 if(!["ACAO","ETF","FII"].includes(input.kind)||!/^2026-\d{2}-\d{2}$/.test(input.asOf||"")||!require("./calendar.cjs").validDate(input.asOf))throw Error("Escolha ação, ETF ou FII e referência em 2026.");
 const sales=cents(input.sales,"Vendas"),cost=cents(input.cost,"Custo de aquisição"),fees=cents(input.fees||0,"Despesas"),loss=cents(input.lossCarry||0,"Prejuízo anterior da mesma modalidade"),withheld=cents(input.withheld||0,"IR retido");
 const gain=sales-cost-fees,exempt=input.kind==="ACAO"&&!input.dayTrade&&sales<=2000000;
 const rate=input.kind==="FII"||input.dayTrade?0.20:0.15;
 const taxable=exempt?0:Math.max(0,gain-loss);
 return {sales,gain,exempt,irRate:rate,taxable,ir:Math.max(0,Math.round(taxable*rate)-withheld),
   lossCarry:gain<0?loss-gain:exempt?loss:Math.max(0,loss-gain),verified:"2026-11-27",
   sources:{rules:"https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/pagamento/renda-variavel/bolsa-de-valores-1/bolsa-de-valores",fii:"https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/pagamento/renda-variavel/fundos-de-investimento-no-brasil"},
   coverage:"Apuração mensal simplificada de ações, ETFs de renda variável e FII domésticos na mesma modalidade. Use custo médio e prejuízo compensável conferidos. Não abrange dividendos, exterior, opções, fundos de renda fixa, compensação cruzada ou emissão de DARF."};
}
module.exports={fixedIncome,variableIncome,returns,sources};
