const core=require("./core.cjs"),knowledge=require("./knowledge.cjs");
function validateOutput(output){
 const issues=[];let visited=0;
 function walk(value,path,depth){
   if(++visited>50000||depth>25){if(!issues.includes("Saída acima do limite de complexidade"))issues.push("Saída acima do limite de complexidade");return;}
   if(typeof value==="number"&&!Number.isFinite(value))issues.push("Valor não finito em "+path);
   if(value&&typeof value==="object")for(const [key,item] of Object.entries(value)){if(visited>50000)break;walk(item,path+"."+key,depth+1);}
 }
 if(!output||typeof output!=="object")issues.push("Saída estruturada ausente");else walk(output,"resultado",0);
 return {valid:issues.length===0,issues};
}
function checks(v,s,m){
 const previous=core.snapshot(v.state,m-1);
 const total=(items,month)=>items.filter(i=>!i.ign&&i.tipo!=="Entrada"&&i.m<=month&&i.mEnd>=month).reduce((sum,i)=>sum+Math.round(i.val*100),0);
 const invoices=(v.invoiceTotals||[]).map(row=>{
   const actual=s.rawItems.filter(i=>i.file===row.file&&i.m===row.month&&!/pagamento/i.test(i.desc)).reduce((sum,i)=>sum+Math.round((i.val0??i.val)*100),0);
   return {...row,actual,difference:actual-row.cents,coverage:"Compras e créditos identificados. Saldo anterior e encargos ausentes exigem informação adicional."};
 });
 const balances=(v.balanceChecks||[]).map(check=>{
   const file=v.state.arquivos.find(f=>f.nome===check.file&&f.ofx);
   if(!file)return {...check,status:"arquivo ausente"};
   const entries=file.ofx.entries.filter(e=>e.day>=check.start&&e.day<=check.end);
   const calculated=check.opening+entries.reduce((sum,e)=>sum+e.amount,0);
   return {...check,calculated,difference:calculated-check.closing,status:check.complete?(calculated===check.closing?"conciliado":"divergência"):"cobertura incompleta"};
 });
 const installments=s.rawItems.filter(i=>i.N>1&&(i.n<1||i.n>i.N||!Number.isFinite(i.val))).map(i=>({id:i.id,description:i.desc,message:"Parcela inconsistente"}));
 const unknownRecurring=s.economy.ass.filter(a=>!knowledge.relevant(v,4).some(k=>k.key==="recurrence:"+a.k));
 const agentOutputs=(v.jobs||[]).filter(j=>j.status==="concluído").slice(-100).map(j=>({agent:j.agent,job:j.id,...validateOutput(j.output)}));
 return {agentOutputs,allocationIssues:s.rawItems.filter(i=>i.allocationError).map(i=>({id:i.id,message:i.allocationError})),invoices,balances,installments,unknownRecurring,periodComparison:{current:total(s.items,m),previous:total(previous.items,m-1),difference:total(s.items,m)-total(previous.items,m-1)}};
}
module.exports={checks,validateOutput};
