const {analyze}=require("./engine.cjs");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function report(v,month,format,period="month",start,options={}){
 if(!["month","year","week","custom"].includes(period))throw Error("Período inválido.");
 let data=analyze(v,11,month),periodLabel=Math.floor(month/12)+"-"+String(month%12+1).padStart(2,"0");
 let coverage="Inclui parcelas conhecidas projetadas no período.";
 if(period==="year"){
   const first=Math.floor(month/12)*12;
   const months=Array.from({length:12},(_,index)=>analyze(v,11,first+index));
   const categories=new Map();
   for(const item of months)for(const category of item.categories)categories.set(category.name,(categories.get(category.name)||0)+category.cents);
   data={...data,income:months.reduce((sum,item)=>sum+item.income,0),expenses:months.reduce((sum,item)=>sum+item.expenses,0),categories:[...categories].map(([name,cents])=>({name,cents}))};
   periodLabel=String(Math.floor(month/12));
 }
 if(period==="week"){
   if(typeof start!=="string"||!/^20\d{2}-\d{2}-\d{2}$/.test(start))throw Error("Informe a data inicial da semana.");
   const date=new Date(start+"T00:00:00Z");
   if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==start)throw Error("Data inválida.");
   const end=new Date(date.getTime()+7*86400000).toISOString().slice(0,10);
   const core=require("./core.cjs"),snapshot=core.snapshot(v.state,month);
   const entries=snapshot.items.filter(i=>!i.ign&&core.isoD(i.date)>=start&&core.isoD(i.date)<end);
   const sum=incoming=>entries.filter(i=>(i.tipo==="Entrada")===incoming).reduce((sum,i)=>sum+Math.round(i.val*100),0);
   const categories=new Map();
   for(const item of entries.filter(i=>i.tipo!=="Entrada"))categories.set(item.cat,(categories.get(item.cat)||0)+Math.round(item.val*100));
   data={...data,income:sum(true),expenses:sum(false),categories:[...categories].map(([name,cents])=>({name,cents}))};
   periodLabel=start+" até "+new Date(date.getTime()+6*86400000).toISOString().slice(0,10);
   coverage="Lançamentos com data no intervalo. Projeções de parcelas futuras excluídas.";
 }
 if(period==="custom"||options.category||options.person){
   const core=require("./core.cjs"),snapshot=core.snapshot(v.state,month);
   let selected=snapshot.items.filter(i=>!i.ign);
   if(options.category)selected=selected.filter(i=>i.cat===options.category||i.sub===options.category);
   if(options.person)selected=selected.filter(i=>(v.state.cartoes[i.cardKey]||{}).resp===options.person);
   if(period==="custom"){
     if(!require("./calendar.cjs").validDate(start)||!require("./calendar.cjs").validDate(options.end)||start>options.end)throw Error("Intervalo de relatório inválido.");
     selected=selected.filter(i=>core.isoD(i.date)>=start&&core.isoD(i.date)<=options.end);
     periodLabel=start+" até "+options.end;
     coverage="Lançamentos datados no intervalo e filtros escolhidos. Parcelas futuras excluídas.";
   }else{
     if(period==="week"){
       const end=new Date(Date.parse(start+"T12:00:00Z")+7*86400000).toISOString().slice(0,10);
       selected=selected.filter(i=>core.isoD(i.date)>=start&&core.isoD(i.date)<end);
     }else{
       const first=period==="year"?Math.floor(month/12)*12:month,last=period==="year"?first+11:month;
       selected=selected.flatMap(i=>Array.from({length:last-first+1},(_,n)=>first+n).filter(m=>i.m<=m&&i.mEnd>=m).map(m=>({...i,reportMonth:m})));
     }
   }
   const cats=new Map();
   for(const item of selected.filter(i=>i.tipo!=="Entrada"))cats.set(item.cat,(cats.get(item.cat)||0)+Math.round(item.val*100));
   data={...data,income:selected.filter(i=>i.tipo==="Entrada").reduce((s,i)=>s+Math.round(i.val*100),0),expenses:selected.filter(i=>i.tipo!=="Entrada").reduce((s,i)=>s+Math.round(i.val*100),0),categories:[...cats].map(([name,cents])=>({name,cents}))};
 }
 const core=require("./core.cjs");
 const evolution=Array.from({length:12},(_,n)=>{const m=month-11+n,s=core.snapshot(v.state,m);return {month:Math.floor(m/12)+"-"+String(m%12+1).padStart(2,"0"),assets:v.scope==="family"&&!s.holdings.length?"Não informado":Math.round(s.investments*100)};});
 const all=core.snapshot(v.state,month).items.filter(i=>!i.ign&&(!options.category||i.cat===options.category||i.sub===options.category)&&(!options.person||(v.state.cartoes[i.cardKey]||{}).resp===options.person));
 let previousEntries;
 if(period==="week"||period==="custom"){
   const from=Date.parse(start+"T12:00:00Z"),to=period==="week"?from+7*86400000:Date.parse(options.end+"T12:00:00Z")+86400000,span=to-from;
   previousEntries=all.filter(i=>{const day=Date.parse(core.isoD(i.date)+"T12:00:00Z");return day>=from-span&&day<from;});
 }else{
   const first=period==="year"?Math.floor(month/12)*12-12:month-1,last=period==="year"?first+11:first;
   previousEntries=all.flatMap(i=>Array.from({length:last-first+1},(_,n)=>first+n).filter(m=>i.m<=m&&i.mEnd>=m).map(()=>i));
 }
 const previousIncome=previousEntries.filter(i=>i.tipo==="Entrada").reduce((s,i)=>s+Math.round(i.val*100),0),previousExpenses=previousEntries.filter(i=>i.tipo!=="Entrada").reduce((s,i)=>s+Math.round(i.val*100),0);
 if(v.scope==='family')coverage='Compromissos aprovados do grupo. Receitas bancárias e saldo não apurados; renda declarada não é depósito confirmado. '+v.familyContext.coverage;
 const rows=[["Período",periodLabel],["Receitas (centavos)",data.income],["Despesas (centavos)",data.expenses],["Diferença receitas e despesas (centavos)",data.income-data.expenses],["Cobertura",coverage],...data.categories.map(c=>[c.name,c.cents])];
 if(v.scope==='family'){rows[1]=['Receitas bancárias','Não apuradas'];rows[2][0]='Compromissos aprovados (centavos)';rows[3]=['Saldo bancário','Não apurado'];rows.push(['Renda mensal declarada autorizada (centavos)',v.familyContext.incomeDeclared],['Renda compartilhada por todos',v.familyContext.incomeComplete?'Sim':'Não'],['Pagamentos originais confirmados no mês (centavos)',v.familyContext.budget.confirmedPayments]);}
 if(v.scope==='family'&&v.familyContext.cash){const cash=v.familyContext.cash;rows.push(['Caixa conjunto · saldo registrado (centavos)',cash.balance],['Caixa · minha contribuição do mês (centavos)',cash.ownContributed],['Caixa · cobertura',cash.source],['Contribuições internas excluídas da renda familiar','Sim']);}
 rows.push(["Receitas no período anterior equivalente (centavos)",previousIncome],["Despesas no período anterior equivalente (centavos)",previousExpenses],["Variação das despesas (centavos)",data.expenses-previousExpenses],["Tendência",previousExpenses===0?"Histórico insuficiente":data.expenses>previousExpenses?"Despesas aumentaram":data.expenses<previousExpenses?"Despesas diminuíram":"Despesas estáveis"]);
 if(v.state.sharing?.expenses.length){const shared=require("./sharing.cjs").view(v,{month});rows.push(["Compartilhamentos · valores vinculados aos ciclos do mês","centavos"],...Object.entries(shared.totals).map(([key,cents])=>[({grossExpense:"Despesa bruta",grossPaid:"Valor original pago",ownPortion:"Participação própria",received:"Recuperações confirmadas",pending:"Recuperações pendentes",paidOut:"Participações pagas",netCurrent:"Desembolso líquido atual",expectedFinal:"Custo final esperado"})[key],cents]));}
 rows.push(["Evolução patrimonial · valores cadastrados, sem avaliação de mercado","centavos"],...evolution.map(p=>[p.month,p.assets]));
 if(format==="xlsx"){const x=require("xlsx"),wb=x.utils.book_new();x.utils.book_append_sheet(wb,x.utils.aoa_to_sheet(rows),"Resumo");return {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",bytes:x.write(wb,{type:"buffer",bookType:"xlsx"})};}
 if(format==="csv")return {type:"text/csv; charset=utf-8",bytes:Buffer.from("\ufeff"+rows.map(row=>row.map(c=>'"'+String(c).replace(/"/g,'""').replace(/^[=+@-]/,"'$&")+'"').join(";")).join("\r\n"))};
 if(format!=="html")throw Error("Formato indisponível.");
 const companies=require("../src/companies.js"),registered=new Map();for(const item of all){const day=core.isoD(item.date),inside=period==="week"?day>=start&&day<new Date(Date.parse(start+"T12:00:00Z")+7*86400000).toISOString().slice(0,10):period==="custom"?day>=start&&day<=options.end:period==="year"?item.m<=Math.floor(month/12)*12+11&&item.mEnd>=Math.floor(month/12)*12:item.m<=month&&item.mEnd>=month;if(inside){const c=companies.recognize(item.desc,v.state,item.cat);if(c.recognized)registered.set(c.id,c);}}
 const companyIcons=registered.size?'<section><h2>Empresas identificadas neste período</h2>'+[...registered.values()].map(c=>'<span style="display:inline-block;margin:8px"><img width="28" height="28" alt="" src="'+esc(companies.icon(c))+'"> '+esc(c.name)+'</span>').join("")+'</section>':"";
 const max=Math.max(1,...data.categories.map(c=>Math.abs(c.cents)));
 const chart='<section aria-label="Despesas por categoria">'+data.categories.map(c=>'<p>'+esc(c.name)+' · R$ '+(c.cents/100).toFixed(2).replace(".",",")+'</p><div style="height:12px;background:#17806b;width:'+Math.round(Math.max(0,c.cents)/max*100)+'%"></div>').join("")+'</section>';
 const presentation=v.reportPresentation||require('./journey.cjs').answer(v,11,'comunicacao06')||'Combinação dos três',tableHTML='<table>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</table>',textHTML=rows.map(r=>'<p>'+r.map(esc).join(' · ')+'</p>').join(''),details=presentation==='Texto'?textHTML:presentation==='Gráfico'?'':tableHTML,chartHTML=['Texto','Tabela'].includes(presentation)?'':chart;
 const executive=v.scope==='family'?'Compromissos aprovados no período: '+(data.expenses/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+'. Saldo bancário não apurado.':'Resumo executivo: diferença entre receitas e despesas conhecidas de '+((data.income-data.expenses)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+'. Maior categoria: '+([...data.categories].sort((a,b)=>b.cents-a.cents)[0]?.name||'dados insuficientes')+'.';
 return {type:"text/html; charset=utf-8",bytes:Buffer.from('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Relatório Finan-as</title><style>body{font:15px system-ui;margin:40px auto;padding:0 24px;max-width:1000px;background:#F5F5F0;color:#134E4A}h1{font-size:36px;letter-spacing:-1px}table{width:100%;border-collapse:collapse;background:white;border-radius:18px}td,th{padding:12px;border-bottom:1px solid #DEE7E1;text-align:left}img{vertical-align:middle;border-radius:8px}section{padding:20px;background:white;border-radius:18px;margin:20px 0}@media print{body{background:white;margin:0}}</style><h1>Resumo financeiro</h1><p>Fonte · lançamentos importados e manuais. Última importação '+esc(data.lastImport||"ausente")+'</p><p>'+esc(coverage)+'</p>'+details+'<p>'+esc(executive)+'</p>'+chartHTML+companyIcons+'<p>Use a impressão do navegador para salvar PDF.</p></html>')};
}
function analysisReport(v,agent,month,format="html"){
 if(![5,6,8].includes(agent)||!Number.isInteger(month)||month<22800||month>26400)throw Error("Análise ou período inválido.");
 const title={5:"Economia",6:"Orçamento e planejamento",8:"Investimentos"}[agent],data=analyze(v,agent,month),rows=[["Campo / evidência","Valor original"]];
 function flatten(value,path="",depth=0){if(rows.length>3000||depth>8)return;if(value&&typeof value==="object"){for(const [key,item]of Object.entries(value))flatten(item,path?path+" / "+key:key,depth+1);}else rows.push([path,value===null||value===undefined?"Não informado":String(value)]);}flatten(data);
 if(format==="csv")return {type:"text/csv; charset=utf-8",bytes:Buffer.from("\ufeff"+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""').replace(/^[=+@-]/,"'$&")+'"').join(";")).join("\r\n"))};
 if(format==="xlsx"){const x=require("xlsx"),book=x.utils.book_new();x.utils.book_append_sheet(book,x.utils.aoa_to_sheet(rows),"Análise");return {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",bytes:x.write(book,{type:"buffer",bookType:"xlsx"})};}
 if(format!=="html")throw Error("Formato inválido.");
 const companies=require("../src/companies.js"),holdings=agent===8?require("./core.cjs").snapshot(v.state,month).holdings:[],icons=holdings.map(h=>{const c=companies.recognize(h.institution||h.name,v.state);return '<p><img width="28" height="28" alt="'+esc(c.name)+'" src="'+esc(companies.icon(c))+'"> '+esc(h.name)+'</p>';}).join("");
 return {type:"text/html; charset=utf-8",bytes:Buffer.from('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>'+title+'</title><style>body{font:15px system-ui;background:#F5F5F0;color:#134E4A;margin:40px}table{border-collapse:collapse;width:100%}td{padding:10px;border-bottom:1px solid #ccc}img{vertical-align:middle}h1{font-size:32px}</style><h1>'+title+'</h1><p>Finan-as · '+month+' · última importação '+esc(v.lastImport||"não informada")+'</p><p>Valores monetários inteiros produzidos pelos agentes são expressos em centavos; os campos val e v dos investimentos são expressos em reais. Dados ausentes não foram estimados.</p>'+icons+'<table>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join("")+'</tr>').join("")+'</table><p>Imprima para salvar PDF.</p></html>')};
}
module.exports={report,analysisReport};
