const sh=require("../src/sharing.js"),core=require("./core.cjs"),learning=require("./learning.cjs");
const crypto=require("node:crypto");
function options(v,input={}){return {...input,learned:require("./knowledge.cjs").relevant(v,4).filter(k=>k.key.startsWith("payer:")).map(k=>k.value)};}
function view(v,input={}){const s=core.snapshot(v.state,input.month??core.monthIndex(new Date()));return {...sh.summary(v.state,s.rawItems,options(v,input)),lastImport:v.lastImport||v.state.lastStatementImport||null,rev:v.rev,transactions:s.rawItems.map(sh.transaction),mode:"server"};}
function command(v,input){
 if(input.rev!==v.rev)throw Error("Os dados do servidor mudaram. Atualize antes de confirmar.");
 const snapshot=core.snapshot(v.state,core.monthIndex(new Date())),result=sh.mutate(v.state,input,snapshot.rawItems,options(v));
 if(input.learnAlias){const personId=input.personId,alias=String(input.learnAlias).trim();if(!v.state.sharing.participants.some(p=>p.id===personId)||alias.length<3||alias.length>100)throw Error("Confira o participante e o alias a aprender.");learning.record(v,{source:"corrections",agent:3,key:"payer:"+crypto.createHash("sha256").update(sh.norm(alias)).digest("hex"),value:{personId,alias},explicit:true,type:"procedimental"});}
 learning.record(v,{id:"sharing:"+(v.state.sharing.audit.at(-1)?.id||crypto.randomUUID()),source:"corrections",agent:4,key:"sharing:decision:"+crypto.randomUUID(),reference:result?.id,value:{action:input.action,reference:result?.id||null},explicit:true,type:"episódica"});
 v.rev++;v.state.atualizado=new Date().toISOString();return {...view(v),model:JSON.parse(JSON.stringify(v.state.sharing)),result};
}
function reconcile(v){
 if(!v.state.sharing?.expenses.length)return null;const snapshot=core.snapshot(v.state,core.monthIndex(new Date()));
 const before=JSON.stringify(v.state.sharing),next={sharing:JSON.parse(before)};sh.mutate(next,{action:"reconcile",confirm:true},snapshot.rawItems,options(v));
 const comparable=d=>JSON.stringify({cycles:d.cycles,receipts:d.receipts,candidates:d.candidates});if(comparable(next.sharing)===comparable(v.state.sharing))return view(v);v.state.sharing=next.sharing;
 // O evento registra somente referências, sem duplicar extratos ou conversas.
 if(JSON.stringify(v.state.sharing)!==before){v.rev++;learning.record(v,{source:"outcomes",agent:4,key:"sharing:reconciliation",value:{candidates:v.state.sharing.candidates.length,automatic:v.state.sharing.receipts.filter(r=>r.automatic&&!r.reversed).length},type:"desempenho"});}
 return view(v);
}
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function report(v,{format="html",...filters}={}){
 const view=module.exports.view(v,filters);const rows=[["Pessoa","Despesa","Competência","Vencimento","Devido (centavos)","Recebido (centavos)","Pendente (centavos)","Situação"],...view.charges.map(q=>[view.participants.find(p=>p.id===q.personId)?.name,view.expenses.find(e=>e.id===q.expenseId)?.title,sh.iso(q.month),q.due,q.amount,q.received,q.remaining,q.status])];
 if(format==="csv")return {type:"text/csv; charset=utf-8",bytes:Buffer.from("\ufeff"+rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""').replace(/^[=+@-]/,"'$&")+'"').join(";")).join("\r\n"))};
 if(format==="xlsx"){const x=require("xlsx"),w=x.utils.book_new();x.utils.book_append_sheet(w,x.utils.aoa_to_sheet(rows),"Compartilhamentos");return {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",bytes:x.write(w,{type:"buffer",bookType:"xlsx"})};}
 if(format!=="html")throw Error("Formato inválido.");
 return {type:"text/html; charset=utf-8",bytes:Buffer.from('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Compartilhamentos</title><style>body{font:15px system-ui;margin:40px auto;padding:0 24px;max-width:1000px;background:#F5F5F0;color:#134E4A}h1{font-size:36px;letter-spacing:-1px}table{width:100%;border-collapse:collapse;background:white;border-radius:18px}td,th{padding:12px;border-bottom:1px solid #DEE7E1;text-align:left}img{vertical-align:middle;border-radius:8px}section{padding:20px;background:white;border-radius:18px;margin:20px 0}@media print{body{background:white;margin:0}}</style><h1>Demonstrativo de compartilhamentos</h1><p>Última atualização de extratos: '+esc(view.lastImport||"ausente")+'</p><p>Esperados não são recebimentos confirmados.</p><table>'+rows.map((r,i)=>'<tr>'+r.map((c,j)=>'<'+(i?'td':'th')+'>'+(i&&j===1?'<img width="28" height="28" alt="" src="'+esc(require('../src/companies.js').icon(require('../src/companies.js').recognize(c,v.state)))+'"> ':'')+esc(c)+'</'+(i?'td':'th')+'>').join("")+'</tr>').join("")+'</table><p>Imprima para salvar como PDF. Valores em centavos.</p></html>')};
}
function insight(v,agent,month){
 const data=view(v,{month});
 const result={totals:data.totals,lastImport:v.lastImport,coverage:data.coverage,issues:data.issues.slice(0,20)};
 if([1,4,12].includes(agent))result.pending=data.charges.filter(q=>q.remaining>0).slice(0,30);
 if(agent===4)result.candidates=data.candidates.slice(0,30);
 const raw=agent===5?core.snapshot(v.state,month).rawItems:null;
 if(agent===5)result.subscriptions=data.expenses.filter(e=>e.versions.at(-1).type==="subscription").slice(0,50).map(e=>({id:e.id,title:e.title,...sh.summary(v.state,raw,{month,expenseId:e.id}).totals}));
 if(agent===3){const people=data.participants;result.payers=data.transactions.filter(t=>t.direction==="incoming").slice(-100).map(t=>({transactionId:t.id,matches:people.filter(p=>[p.name,...p.aliases,...options(v).learned.filter(k=>k.personId===p.id).map(k=>k.alias)].some(a=>sh.norm(a).length>=3&&(" "+sh.norm(t.payer+" "+t.description)+" ").includes(" "+sh.norm(a)+" "))).map(p=>p.id)}));}
 return result;
}
function projections(v,from,count){
 return projectionsFrom(v.state.sharing,core.snapshot(v.state,from).rawItems,from,count);
}
function projectionsFrom(model,raw,from,count){
 if(!model)return [];const d=JSON.parse(JSON.stringify(model));sh.ensure(d,from+count);sh.checkReceipts(d,raw.map(sh.transaction));const charges=sh.charges(d);
 return Array.from({length:count},(_,i)=>{const month=from+i+1,cycles=d.cycles.filter(c=>!c.superseded&&c.month===month);return {month,gross:cycles.filter(c=>c.payerId==="self").reduce((s,c)=>s+c.total,0),expectedRecoveries:charges.filter(q=>q.direction==="incoming"&&sh.month(q.due)===month).reduce((s,q)=>s+q.remaining,0),expectedPayables:charges.filter(q=>q.direction==="outgoing"&&sh.month(q.due)===month).reduce((s,q)=>s+q.remaining,0),alreadyReceivedForCycle:charges.filter(q=>q.direction==="incoming"&&q.month===month).reduce((s,q)=>s+q.received,0)};});
}
module.exports={view,command,reconcile,report,insight,projections,projectionsFrom};
