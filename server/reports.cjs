const {analyze}=require("./engine.cjs");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function report(v,month,format){
 const data=analyze(v,11,month);
 const rows=[["Período",Math.floor(data.month/12)+"-"+String(data.month%12+1).padStart(2,"0")],["Receitas (centavos)",data.income],["Despesas (centavos)",data.expenses],...data.categories.map(c=>[c.name,c.cents])];
 if(format==="xlsx"){const x=require("xlsx"),wb=x.utils.book_new();x.utils.book_append_sheet(wb,x.utils.aoa_to_sheet(rows),"Resumo");return {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",bytes:x.write(wb,{type:"buffer",bookType:"xlsx"})};}
 if(format==="csv")return {type:"text/csv; charset=utf-8",bytes:Buffer.from("\ufeff"+rows.map(row=>row.map(c=>'"'+String(c).replace(/"/g,'""').replace(/^[=+@-]/,"'$&")+'"').join(";")).join("\r\n"))};
 if(format!=="html")throw Error("Formato indisponível.");
 return {type:"text/html; charset=utf-8",bytes:Buffer.from('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Relatório Finan-as</title><h1>Resumo financeiro</h1><p>Fonte · lançamentos importados e manuais. Última importação '+esc(data.lastImport||"ausente")+'</p><table>'+rows.map(r=>"<tr>"+r.map(c=>"<td>"+esc(c)+"</td>").join("")+"</tr>").join("")+'</table><p>Use a impressão do navegador para salvar PDF.</p></html>')};
}
module.exports={report};
