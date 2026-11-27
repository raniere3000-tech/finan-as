const {analyze}=require("./engine.cjs");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function report(v,month,format,period="month",start){
 if(!["month","year","week"].includes(period))throw Error("Período inválido.");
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
 const rows=[["Período",periodLabel],["Receitas (centavos)",data.income],["Despesas (centavos)",data.expenses],["Cobertura",coverage],...data.categories.map(c=>[c.name,c.cents])];
 if(format==="xlsx"){const x=require("xlsx"),wb=x.utils.book_new();x.utils.book_append_sheet(wb,x.utils.aoa_to_sheet(rows),"Resumo");return {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",bytes:x.write(wb,{type:"buffer",bookType:"xlsx"})};}
 if(format==="csv")return {type:"text/csv; charset=utf-8",bytes:Buffer.from("\ufeff"+rows.map(row=>row.map(c=>'"'+String(c).replace(/"/g,'""').replace(/^[=+@-]/,"'$&")+'"').join(";")).join("\r\n"))};
 if(format!=="html")throw Error("Formato indisponível.");
 return {type:"text/html; charset=utf-8",bytes:Buffer.from('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Relatório Finan-as</title><h1>Resumo financeiro</h1><p>Fonte · lançamentos importados e manuais. Última importação '+esc(data.lastImport||"ausente")+'</p><table>'+rows.map(r=>"<tr>"+r.map(c=>"<td>"+esc(c)+"</td>").join("")+"</tr>").join("")+'</table><p>Use a impressão do navegador para salvar PDF.</p></html>')};
}
module.exports={report};
