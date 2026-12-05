// Skills dos agentes que rodam no aparelho e no servidor (mesmo código, sem rede, sem dados saindo).
// Itens no formato do núcleo: {m, mEnd, val (reais), tipo, desc, cat, N, ign, date, est}.
(function(root){
 const c=v=>Math.round((+v||0)*100);
 const saida=i=>!i.ign&&i.tipo!=='Entrada';
 const diasNoMes=m=>new Date(Math.floor(m/12),m%12+1,0).getDate();
 const mediana=a=>{const o=[...a].sort((x,y)=>x-y),k=o.length>>1;return o.length%2?o[k]:Math.round((o[k-1]+o[k])/2);};

 // A5 · Aumento de assinatura: cobrança fixa (mesma loja, valor estável) que ficou mais cara.
 function priceHikes(items,month,merchant,{minPct=5,minCents=100,window=6}={}){
  const grupos=new Map();
  for(const i of items)if(saida(i)&&(i.N||1)<=1&&i.m<=month&&i.m>month-window){const k=merchant(i.desc||'');if(!k)continue;const g=grupos.get(k)||{merchant:k,category:i.cat,months:{}};g.months[i.m]=(g.months[i.m]||0)+c(i.val);grupos.set(k,g);}
  const out=[];
  for(const g of grupos.values()){
   const meses=Object.keys(g.months).map(Number).sort((a,b)=>a-b);if(meses.length<3)continue;
   const ultimo=meses.at(-1);if(ultimo<month-1)continue;
   const antes=meses.slice(0,-1).map(m=>g.months[m]),base=mediana(antes),atual=g.months[ultimo];
   const media=antes.reduce((s,n)=>s+n,0)/antes.length,cv=media?Math.sqrt(antes.reduce((s,n)=>s+(n-media)**2,0)/antes.length)/media:1;
   if(cv>0.1||!base)continue;// não é cobrança fixa
   const dif=atual-base;if(dif<minCents||dif/base*100<minPct)continue;
   out.push({merchant:g.merchant,category:g.category,previousCents:base,currentCents:atual,differenceCents:dif,percent:Math.round(dif/base*1000)/10,month:ultimo,annualImpactCents:dif*12,evidenceMonths:meses.length});
  }
  return out.sort((a,b)=>b.annualImpactCents-a.annualImpactCents);
 }

 // A6 · Ritmo do mês: gastos variáveis até hoje comparados com a média dos meses anteriores no mesmo ponto do mês.
 function spendingPace(items,month,today=new Date()){
  const mesHoje=today.getFullYear()*12+today.getMonth(),dim=diasNoMes(month);
  const dia=month<mesHoje?dim:month>mesHoje?0:today.getDate();
  const variavel=m=>items.filter(i=>saida(i)&&(i.N||1)<=1&&i.m===m);
  const gasto=variavel(month).reduce((s,i)=>s+c(i.val),0);
  const anteriores=[1,2,3].map(k=>month-k).map(m=>variavel(m).reduce((s,i)=>s+c(i.val),0)).filter(v=>v>0);
  const base={month,day:dia,daysInMonth:dim,spentCents:gasto,monthsCompared:anteriores.length};
  if(!anteriores.length)return {...base,status:'sem-historico',averageCents:null,expectedSoFarCents:null,projectedCents:null,differenceCents:null};
  const media=Math.round(anteriores.reduce((s,n)=>s+n,0)/anteriores.length),esperado=Math.round(media*dia/dim);
  // O que já foi gasto + o resto do mês no ritmo diário médio (não multiplica o começo do mês, que concentra contas grandes).
  const projetado=Math.round(gasto+media*(dim-dia)/dim);
  const status=dia===0?'mes-futuro':projetado>media*1.1?'acima':projetado<media*0.9?'abaixo':'no-ritmo';
  return {...base,status,averageCents:media,expectedSoFarCents:esperado,projectedCents:projetado,differenceCents:projetado-media,dailyAverageToMatchCents:dia<dim?Math.max(0,Math.round((media-gasto)/(dim-dia))):null};
 }

 // A10 · Posso comprar? A parcela cabe na sobra média dos últimos meses, já descontadas as parcelas que continuam?
 function affordability(items,month,{priceCents,installments=1}={}){
  const preco=Math.round(+priceCents||0),n=Math.max(1,Math.min(48,Math.round(+installments||1)));
  if(!(preco>0))throw Error('Informe o preço em centavos.');
  const meses=[1,2,3].map(k=>month-k);
  const total=(m,entrada)=>items.filter(i=>!i.ign&&(i.tipo==='Entrada')===entrada&&i.m<=m&&(i.mEnd??i.m)>=m).reduce((s,i)=>s+c(i.val),0);
  const comRenda=meses.filter(m=>total(m,true)>0);
  const parcela=Math.ceil(preco/n),proximo=month+1;
  const comprometido=items.filter(i=>saida(i)&&(i.N||1)>1&&i.m<=proximo&&(i.mEnd??i.m)>=proximo).reduce((s,i)=>s+c(i.val),0);
  if(!comRenda.length)return {verdict:'sem-renda',installmentCents:parcela,installments:n,priceCents:preco,message:'Registre suas entradas para saber se a compra cabe.'};
  const renda=Math.round(comRenda.reduce((s,m)=>s+total(m,true),0)/comRenda.length),gastos=Math.round(comRenda.reduce((s,m)=>s+total(m,false),0)/comRenda.length);
  const sobra=renda-gastos,depois=sobra-parcela;
  const verdict=depois>=renda*0.1?'cabe':depois>=0?'aperta':'nao-cabe';
  return {verdict,priceCents:preco,installments:n,installmentCents:parcela,averageIncomeCents:renda,averageExpensesCents:gastos,averageFreeCents:sobra,freeAfterCents:depois,committedNextMonthCents:comprometido,lastInstallmentMonth:month+n,monthsCompared:comRenda.length,
   message:verdict==='cabe'?'Cabe: depois da parcela ainda sobra pelo menos 10% da sua renda média.':verdict==='aperta'?'Cabe, mas aperta: sobra menos de 10% da renda depois da parcela.':'Não cabe: a parcela é maior que a sua sobra média.'};
 }

 // A4 · Estornos conciliados: o que foi zerado, abatido em parte ou ficou sem compra correspondente.
 function refunds(items){return items.filter(i=>i.est).map(i=>({id:i.id,description:i.desc,cents:c(i.val),status:i.est,month:i.m}));}

 const api={priceHikes,spendingPace,affordability,refunds};
 root.FinanAgentSkills=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
