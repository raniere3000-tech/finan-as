(function(root,factory){const api=factory(typeof module==="object"&&module.exports?require("./allocations.js"):{validateAllocations:root.validateAllocations});if(typeof module==="object"&&module.exports)module.exports=api;root.FinanSharing=api;})(globalThis,function(legacy){
 const clone=v=>JSON.parse(JSON.stringify(v)),money=n=>{if(!Number.isSafeInteger(n)||n<0||n>1e12)throw Error("Use valores em centavos inteiros, até o limite permitido.");return n;};
 const text=(s,max=100)=>{if(typeof s!=="string"||!s.trim()||s.length>max)throw Error("Texto inválido.");return s.trim();};
 const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
 const uid=()=>globalThis.crypto?.randomUUID?.()||"sh-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
 const date=s=>{if(typeof s!=="string"||!/^20\d{2}-\d{2}-\d{2}$/.test(s)||new Date(s+"T12:00:00Z").toISOString().slice(0,10)!==s)throw Error("Data inválida.");return s;};
 const month=s=>Number(s.slice(0,4))*12+Number(s.slice(5,7))-1,iso=m=>Math.floor(m/12)+"-"+String(m%12+1).padStart(2,"0"),today=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const atDay=(m,d)=>iso(m)+"-"+String(Math.min(d,new Date(Date.UTC(Math.floor(m/12),m%12+1,0)).getUTCDate())).padStart(2,"0");
 function init(state){state.sharing||={schema:1,revision:0,participants:[{id:"self",name:"Minha parte",aliases:[],autoReconcile:false}],expenses:[],cycles:[],receipts:[],waivers:[],candidates:[],audit:[],blockedMatches:[]};return state.sharing;}
 function divide(total,shares,method){
  money(total);if(!Array.isArray(shares)||shares.length<2||shares.length>20||new Set(shares.map(s=>s.personId)).size!==shares.length)throw Error("Escolha de 2 a 20 participantes diferentes, incluindo sua parte.");
  if(!["equal","percent","fixed","weights"].includes(method))throw Error("Divisão inválida.");
  const weights=shares.map(s=>method==="equal"?1:money(s.value));
  const sum=weights.reduce((s,n)=>s+n,0);if(!sum||(method==="percent"&&sum!==10000)||(method==="fixed"&&sum!==total))throw Error("Percentuais devem somar 100% e valores individuais devem somar o total.");
  const parts=weights.map((w,i)=>{const product=BigInt(total)*BigInt(w);return {personId:shares[i].personId,cents:Number(product/BigInt(sum)),remainder:product%BigInt(sum),index:i};});
  let left=total-parts.reduce((s,p)=>s+p.cents,0);for(const p of [...parts].sort((a,b)=>a.remainder===b.remainder?a.index-b.index:a.remainder>b.remainder?-1:1))if(left-->0)p.cents++;
  const positive=parts.filter(p=>p.cents>0);if(positive.length>=2)legacy.validateAllocations(positive.map(p=>({cat:p.personId,cents:p.cents})),total);
  return parts.map(({personId,cents})=>({personId,cents}));
 }
 function version(d,input,effective){
  const amount=money(input.amount);if(!amount)throw Error("Informe valor positivo.");
  if(!["subscription","installment","oneoff"].includes(input.type)||!["monthly","quarterly","yearly","weekly","once"].includes(input.periodicity))throw Error("Tipo ou periodicidade inválida.");
  if(!d.participants.some(p=>p.id===input.payerId)||!input.shares?.some(s=>s.personId==="self"))throw Error("Informe o pagador original e inclua sua participação.");
  if(input.shares.some(s=>!d.participants.some(p=>p.id===s.personId)||!Number.isInteger(s.dueDay)||s.dueDay<1||s.dueDay>31))throw Error("Participante ou vencimento inválido.");
  if(!["equal","percent","fixed"].includes(input.method))throw Error("Divisão inválida.");divide(amount,input.shares,input.method);
  const start=date(input.start),end=input.end?date(input.end):null;if(start<effective||end&&end<start)throw Error("Confira início e término.");
  const count=input.type==="installment"?input.count:1;if(!Number.isInteger(count)||count<1||count>120||input.type==="installment"&&count>amount)throw Error("Use de 1 a 120 parcelas.");
  const installmentAmounts=input.installmentAmounts||null;if(installmentAmounts&&(!Array.isArray(installmentAmounts)||installmentAmounts.length!==count||installmentAmounts.some(n=>!money(n))||installmentAmounts.reduce((a,b)=>a+b,0)!==amount))throw Error("Os valores das parcelas devem coincidir com o total e a quantidade.");
  return {installmentAmounts,id:uid(),effectiveFrom:effective,start,end,type:input.type,periodicity:input.type==="installment"?"monthly":input.type==="oneoff"?"once":input.periodicity,amount,count,payerId:input.payerId,method:input.method,shares:clone(input.shares),category:text(input.category||"OUTROS"),sourceTxnId:input.sourceTxnId||null};
 }
 function occurrences(v,through){
  const out=[],base=month(v.start),day=Number(v.start.slice(-2));
  // Parcelas podem ultrapassar 20; a distribuição monetária simples usa quociente e resto.
  let balances=divide(v.amount,v.shares,v.method);
  const count=v.type==="installment"?v.count:v.periodicity==="once"?1:1200;
  for(let n=0;n<count;n++){
   const when=v.periodicity==="weekly"?new Date(Date.parse(v.start+"T12:00:00Z")+n*7*86400000).toISOString().slice(0,10):atDay(base+n*(v.periodicity==="yearly"?12:v.periodicity==="quarterly"?3:1),day);
   if(month(when)>through||v.end&&when>v.end)break;
   const amount=v.type==="installment"?(v.installmentAmounts?v.installmentAmounts[n]:Math.floor(v.amount/v.count)+(n===v.count-1?v.amount%v.count:0)):v.amount;
   let shares;
   if(v.type==="installment"){
    const active=balances.filter(p=>p.cents>0);shares=amount===0?balances.map(p=>({personId:p.personId,cents:0})):active.length===1?[{personId:active[0].personId,cents:amount}]:divide(amount,active.map(p=>({personId:p.personId,value:p.cents})),"weights");
    balances=balances.map(p=>({...p,cents:p.cents-(shares.find(s=>s.personId===p.personId)?.cents||0)}));
   }else shares=divide(amount,v.shares,v.method);
   out.push({date:when,amount,shares,sequence:n+1});
  }return out;
 }
 function ensure(d,through=month(today())+12){
  for(const expense of d.expenses){
   for(let vi=0;vi<expense.versions.length;vi++){
    const v=expense.versions[vi],until=expense.versions[vi+1]?.effectiveFrom||expense.cancelFrom;
    for(const o of occurrences(v,through)){
     if(o.date<v.effectiveFrom||until&&o.date>=until||expense.cancelFrom&&o.date>=expense.cancelFrom)continue;
     const id=expense.id+":"+v.id+":"+o.date;if(d.cycles.some(c=>c.id===id&&!c.superseded))continue;
     if(d.cycles.length>=10000)throw Error("Limite de ciclos atingido.");
     d.cycles.push({id,expenseId:expense.id,versionId:v.id,date:o.date,month:month(o.date),sequence:o.sequence,total:o.amount,payerId:v.payerId,category:v.category,sourceTxnId:(v.type==="installment"||o.sequence===1)?v.sourceTxnId:null,funded:false,shares:o.shares.map(p=>({...p,due:atDay(month(o.date),v.shares.find(s=>s.personId===p.personId).dueDay)<o.date?atDay(month(o.date)+1,v.shares.find(s=>s.personId===p.personId).dueDay):atDay(month(o.date),v.shares.find(s=>s.personId===p.personId).dueDay)}))});
    }
   }
  }return d;
 }
 const paid=(d,chargeId)=>d.receipts.filter(r=>!r.reversed&&!r.needsReview).flatMap(r=>r.allocations).filter(a=>a.chargeId===chargeId).reduce((s,a)=>s+a.cents,0);
 const waived=(d,id)=>d.waivers.filter(w=>!w.reversed&&w.chargeId===id).reduce((s,w)=>s+w.cents,0);
 function charges(d,day=today()){
  return d.cycles.filter(c=>!c.superseded&&!d.participants.some(p=>p.id===c.payerId&&p.jointAccount===true)).flatMap(c=>c.shares.filter(p=>p.personId!==c.payerId&&p.cents>0).map(p=>{
   const id=c.id+":"+p.personId,received=paid(d,id),forgiven=waived(d,id),remaining=Math.max(0,p.cents-received-forgiven),review=d.candidates.some(a=>!a.rejected&&a.allocations.some(x=>x.chargeId===id))||d.receipts.some(r=>!r.reversed&&r.needsReview&&r.allocations.some(a=>a.chargeId===id));
   return {id,cycleId:c.id,expenseId:c.expenseId,month:c.month,date:c.date,personId:p.personId,payerId:c.payerId,due:p.due,amount:p.cents,received,waived:forgiven,remaining,isLate:remaining>0&&p.due<day,status:!remaining?(forgiven?"dispensado":"confirmado"):received>0?"parcial":review?"aguardando conferência":p.due<day?"atrasado":"pendente",direction:c.payerId==="self"?"incoming":p.personId==="self"?"outgoing":"external"};
  }));
 }
 function transaction(raw){return {id:raw.id,key:raw.transactionId?"bank:"+[raw.bank||"",raw.bankAccount||"",raw.transactionId].join("|"):raw.id,date:typeof raw.date==="string"?raw.date:localISO(raw.date),cents:Math.round(Math.abs(raw.val)*100),description:String(raw.desc||""),payer:String(raw.payer||""),transactionId:String(raw.transactionId||""),direction:raw.tipo==="Entrada"?"incoming":"outgoing",ignored:!!raw.ign,m:raw.m,mEnd:raw.mEnd,n:raw.n,N:raw.N,kind:raw.kind,category:raw.cat};}
 function localISO(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
 const used=(d,id)=>d.receipts.filter(r=>!r.reversed&&(r.txnKey||r.txnId)===id).reduce((s,r)=>s+r.amount,0);
 function confirm(d,cmd,transactions,automatic=false,day=today()){
  if(!Array.isArray(cmd.allocations)||!cmd.allocations.length||cmd.allocations.length>100||new Set(cmd.allocations.map(a=>a.chargeId)).size!==cmd.allocations.length)throw Error("Informe parcelas de recebimento distintas.");
  const available=charges(d),allocations=cmd.allocations.map(a=>{
   const charge=available.find(q=>q.id===a.chargeId);if(!charge||!money(a.cents)||a.cents>charge.remaining)throw Error("A cobrança mudou ou a alocação supera o saldo.");return {chargeId:charge.id,cents:a.cents,direction:charge.direction,category:d.cycles.find(c=>c.id===charge.cycleId).category};
  });
  const direction=allocations[0].direction;if(allocations.some(a=>a.direction!==direction))throw Error("Separe entradas, saídas e pagamentos externos.");
  const total=allocations.reduce((s,a)=>s+a.cents,0),txn=cmd.txnId?transactions.find(t=>t.id===cmd.txnId):null;
  if(cmd.txnId&&(!txn||txn.ignored||txn.direction!==direction||used(d,txn.key)+total>txn.cents))throw Error("Movimentação ausente, já utilizada ou com valor insuficiente.");
  if(!txn&&d.receipts.some(r=>!r.reversed&&r.manualReference&&norm(r.manualReference)===norm(cmd.reference)))throw Error("Referência de pagamento manual já utilizada.");
  const when=txn?txn.date:date(cmd.date);if(when>day)throw Error("Recebimentos futuros são esperados, não confirmados.");
  const receipt={id:uid(),txnId:txn?.id||null,txnKey:txn?.key||null,manualReference:txn?null:text(cmd.reference,100),amount:total,date:when,description:txn?.description||text(cmd.note||"Recebimento conferido",300),transactionFingerprint:txn?fingerprint(txn):null,allocations:allocations.map(({chargeId,cents})=>({chargeId,cents})),direction,automatic,bankVerified:txn?.kind==="extrato"&&!!txn.transactionId,created:new Date().toISOString(),reversed:false};
  d.receipts.push(receipt);return receipt;
 }
 function reconcile(d,transactions,day=today(),learned=[]){
  const open=charges(d,day).filter(c=>c.remaining>0),people=d.participants.filter(p=>p.id!=="self"),candidates=[];
  const fingerprints=new Map();for(const t of transactions){const k=JSON.stringify([t.date,t.cents,t.description,t.direction]);fingerprints.set(k,(fingerprints.get(k)||0)+1);}
  for(const t of transactions){
   if(candidates.length>=200)break;if(t.ignored||t.cents<=used(d,t.key)||t.direction!=="incoming")continue;
   const remaining=t.cents-used(d,t.key),words=" "+norm(t.payer+" "+t.description)+" ";
   const identified=people.filter(p=>[p.name,...p.aliases,...learned.filter(l=>l.personId===p.id).map(l=>l.alias)].some(a=>norm(a).length>=3&&words.includes(" "+norm(a)+" ")));
   const pool=open.filter(q=>q.direction==="incoming"&&(!identified.length||identified.some(p=>p.id===q.personId))&&Math.abs(Date.parse(q.due+"T12:00:00Z")-Date.parse(t.date+"T12:00:00Z"))<=365*86400000);
   const choices=[];
   for(const p of identified.length?identified:[{id:null}]){
    const rows=pool.filter(q=>!p.id||q.personId===p.id).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,12);
    for(const q of rows)if(remaining<=q.remaining)choices.push([{chargeId:q.id,cents:remaining}]);
    function subsets(i,sum,list){if(choices.length>=12)return;if(sum===remaining&&list.length>1){choices.push(list);return;}if(sum>=remaining||i===rows.length)return;subsets(i+1,sum+rows[i].remaining,[...list,{chargeId:rows[i].id,cents:rows[i].remaining}]);subsets(i+1,sum,list);}
    subsets(0,0,[]);
   }
   const distinct=[...new Map(choices.map(a=>[JSON.stringify(a),a])).values()];
   const nearChoices=distinct.filter(a=>a.every(x=>{const q=pool.find(q=>q.id===x.chargeId);return q&&Math.abs(Date.parse(t.date)-Date.parse(q.due))<=7*86400000;}));
   for(const allocations of distinct.slice(0,12)){
    const target=pool.find(q=>q.id===allocations[0].chargeId),exp=d.expenses.find(e=>e.id===target?.expenseId),person=people.find(p=>p.id===target?.personId);
    const strong=identified.length===1&&nearChoices.length===1&&JSON.stringify(nearChoices[0])===JSON.stringify(allocations)&&allocations.length===1&&t.kind==="extrato"&&t.transactionId&&[person?.name,...(person?.aliases||[]),...learned.filter(l=>l.personId===person?.id).map(l=>l.alias)].some(a=>norm(a).length>=3&&norm(a)===norm(t.payer))&&allocations[0].cents===target.remaining&&norm(t.description).includes(norm(exp?.title))&&Math.abs(Date.parse(t.date)-Date.parse(target.due))<=7*86400000&&fingerprints.get(JSON.stringify([t.date,t.cents,t.description,t.direction]))===1;
    const history=d.receipts.some(r=>!r.reversed&&r.bankVerified&&r.allocations.some(a=>open.find(q=>q.id===a.chargeId)?.personId===person?.id||d.cycles.some(c=>c.shares.some(p=>c.id+":"+p.personId===a.chargeId&&p.personId===person?.id))));
    if(strong&&history&&person?.autoReconcile&&!d.blockedMatches.includes(t.id)&&!d.blockedMatches.includes("reject:"+t.id)){
     const receipt=confirm(d,{txnId:t.id,allocations},transactions,true,day);for(const a of receipt.allocations){const q=open.find(q=>q.id===a.chargeId);if(q)q.remaining-=a.cents;}break;
    }
    candidates.push({id:t.id+":"+allocations.map(a=>a.chargeId+"="+a.cents).join("|"),txnId:t.id,allocations,identified:identified.map(p=>p.id),confidence:strong?0.98:identified.length===1?0.8:0.2,reason:identified.length===1?(distinct.length===1?"Pagador identificado; confirme a destinação.":"Há mais de uma destinação possível."):"Identidade insuficiente; valor sozinho não comprova pagamento.",timing:t.date<target?.date?"antecipado":t.date>target?.due?"atrasado":"no prazo",rejected:d.blockedMatches.includes("reject:"+t.id)});
   }
  }
  d.candidates=candidates;return candidates;
 }
 function summary(state,raw,options={}){
  const d=clone(init(state)),day=options.today||today(),to=options.through??month(day)+12;ensure(d,to);checkReceipts(d,raw.map(transaction));
  const all=charges(d,day),selected=all.filter(q=>(options.month===undefined?(options.includeFuture||q.date<=day):q.month===options.month)&&(!options.personId||q.personId===options.personId||q.payerId===options.personId)&&(!options.expenseId||q.expenseId===options.expenseId)&&(!options.status||q.status===options.status||options.status==="atrasado"&&q.isLate));
  const cycles=d.cycles.filter(c=>!c.superseded&&(options.month===undefined?(options.includeFuture||c.date<=day):c.month===options.month)&&(!options.expenseId||c.expenseId===options.expenseId)&&(!options.personId||c.shares.some(p=>p.personId===options.personId)));
  const cycleIds=new Set(cycles.map(c=>c.id));
  const ownPortion=cycles.reduce((s,c)=>s+(c.shares.find(p=>p.personId==="self")?.cents||0),0),grossPaid=cycles.filter(c=>c.funded&&c.payerId==="self").reduce((s,c)=>s+c.total,0);
  const received=all.filter(q=>cycleIds.has(q.cycleId)&&q.direction==="incoming").reduce((s,q)=>s+q.received,0),pending=all.filter(q=>cycleIds.has(q.cycleId)&&q.direction==="incoming").reduce((s,q)=>s+q.remaining,0),paidOut=all.filter(q=>cycleIds.has(q.cycleId)&&q.direction==="outgoing").reduce((s,q)=>s+q.received,0),forgiven=all.filter(q=>cycleIds.has(q.cycleId)&&q.direction==="incoming").reduce((s,q)=>s+q.waived,0);
  const transactions=raw.map(transaction),issues=d.receipts.filter(r=>!r.reversed&&r.txnId).flatMap(r=>{const t=transactions.find(t=>t.id===r.txnId);return r.needsReview?[{receiptId:r.id,message:"O extrato vinculado mudou ou está ausente. Confira o recebimento."}]:[];});
  for(const c of cycles.filter(c=>c.funded&&c.sourceTxnId)){const original=raw.find(i=>i.id===c.sourceTxnId);if(!original||original.m>c.month||original.mEnd<c.month||Math.round(Math.abs(original.val)*100)!==c.total||original.est)issues.push({cycleId:c.id,message:"O pagamento original está ausente, mudou ou possui estorno. Confira as participações e o vínculo bancário."});}
  return {participants:d.participants,expenses:d.expenses,cycles,charges:selected,receipts:d.receipts,candidates:d.candidates.filter(c=>!c.rejected),waivers:d.waivers,history:d.audit,issues,revision:d.revision,totals:{grossExpense:cycles.reduce((s,c)=>s+c.total,0),grossPaid,ownPortion,received,pending,paidOut,netCurrent:grossPaid-received+paidOut,expectedFinal:ownPortion+forgiven-all.filter(q=>cycleIds.has(q.cycleId)&&q.direction==="outgoing").reduce((s,q)=>s+q.waived,0)},coverage:"Recebimentos esperados não são saldo disponível. Confira a atualização e a cobertura dos extratos."};
 }
 function mutate(state,command,raw,options={}){
  const current=init(state);if(command.revision!==undefined&&command.revision!==current.revision)throw Error("O compartilhamento mudou. Atualize e confira novamente.");
  if(!command.confirm)throw Error("Confirme a alteração.");const d=clone(current),day=options.today||today(),transactions=raw.map(transaction);ensure(d,options.through??month(day)+12);
  if(command.commandId&&d.audit.some(a=>a.commandId===command.commandId))return {duplicate:true};
  let result;
  switch(command.action){
   case "participant":{
    const old=d.participants.find(p=>p.id===command.id),id=old?.id||uid(),name=text(command.name,100),aliases=(command.aliases||[]).map(a=>text(a,100));if(aliases.length>20||aliases.some(a=>norm(a).length<3))throw Error("Use até vinte aliases com pelo menos três caracteres.");
    if(!old&&d.participants.length>=200)throw Error("Limite de participantes atingido.");const row={id,name,aliases:[...new Set(aliases)],autoReconcile:!!command.autoReconcile};if(old)Object.assign(old,row);else d.participants.push(row);result=row;break;
   }
   case "expense":{
    if(d.expenses.length>=200)throw Error("Limite de compartilhamentos atingido.");
    const input=clone(command.expense),source=input.sourceTxnId?transactions.find(t=>t.id===input.sourceTxnId):null;if(input.sourceTxnId&&(!source||source.direction!=="outgoing"||source.ignored))throw Error("Selecione uma despesa existente válida.");
    if(source&&input.payerId!=="self")throw Error("Uma despesa da sua conta deve ter você como pagador original. Registre despesas pagas por terceiros sem vincular uma saída própria.");
    const v=version(d,input,input.start),e={id:uid(),title:text(input.title),company:String(input.company||"generic").slice(0,40),versions:[v],created:new Date().toISOString(),cancelFrom:null};d.expenses.push(e);ensure(d,options.through??month(day)+12);
    const first=d.cycles.filter(c=>c.expenseId===e.id).sort((a,b)=>a.date.localeCompare(b.date))[0];
    if(source&&first&&(first.month<source.m||first.month>source.mEnd))throw Error("O lançamento original não pertence ao período da despesa.");
    if(input.originalPaid&&first&&first.date<=day){if(v.payerId==="self"&&source&&first.total!==source.cents)throw Error("O valor do ciclo precisa coincidir com a despesa selecionada.");if(source&&d.cycles.some(c=>c.id!==first.id&&!c.superseded&&c.funded&&c.sourceTxnId===source.id&&c.month===first.month))throw Error("Esta despesa já financia outro compartilhamento no mesmo mês.");first.funded=true;first.fundedDate=source?.date||first.date;}
    result=e;break;
   }
   case "revise":{
    const e=d.expenses.find(e=>e.id===command.id);if(!e)throw Error("Compartilhamento ausente.");
    const effective=date(command.effectiveFrom);if(effective<iso(month(day)+1)+"-01"||e.versions.some(v=>v.effectiveFrom===effective))throw Error("Alterações entram em vigor a partir do próximo mês, em datas distintas.");
    const previous=e.versions.filter(v=>v.effectiveFrom<effective).at(-1);if(!previous)throw Error("Vigência inválida.");
    const nextExisting=e.versions.find(v=>v.effectiveFrom>effective);const future=d.cycles.filter(c=>c.expenseId===e.id&&!c.superseded&&c.date>=effective&&(!nextExisting||c.date<nextExisting.effectiveFrom));
    if(future.some(c=>c.funded||d.receipts.some(r=>!r.reversed&&r.allocations.some(a=>a.chargeId.startsWith(c.id+":")))||d.waivers.some(w=>!w.reversed&&w.chargeId.startsWith(c.id+":"))))throw Error("Reverta pagamentos e dispensas dos ciclos futuros antes de mudar seus valores.");
    const next=version(d,{...previous,...command.changes,start:effective,sourceTxnId:null},effective);for(const c of future)c.superseded=true;
    e.versions.push(next);e.versions.sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom));ensure(d,options.through??month(day)+12);result=next;break;
   }
   case "cancel":{
    const e=d.expenses.find(e=>e.id===command.id);if(!e)throw Error("Compartilhamento ausente.");const effective=date(command.effectiveFrom);if(effective<day)throw Error("Cancelamento não pode apagar períodos anteriores.");
    const future=d.cycles.filter(c=>c.expenseId===e.id&&!c.superseded&&c.date>=effective);if(future.some(c=>c.funded||d.receipts.some(r=>!r.reversed&&r.allocations.some(a=>a.chargeId.startsWith(c.id+":")))||d.waivers.some(w=>!w.reversed&&w.chargeId.startsWith(c.id+":"))))throw Error("Reverta pagamentos futuros antes de cancelar esses ciclos.");
    e.cancelFrom=effective;for(const c of future)c.superseded=true;result=e;break;
   }
   case "fund":{
    const cycle=d.cycles.find(c=>c.id===command.cycleId&&!c.superseded);if(!cycle||cycle.funded)throw Error("Ciclo ausente ou já pago.");if(cycle.date>day)throw Error("Registre pagamentos originais somente após a data do ciclo.");
    const t=command.txnId?transactions.find(t=>t.id===command.txnId):null;if(command.txnId&&(!t||t.direction!=="outgoing"||t.ignored||t.cents!==cycle.total))throw Error("Confira a despesa original e seu valor.");
    if(t&&((cycle.payerId!=="self"&&!d.participants.some(p=>p.id===cycle.payerId&&p.jointAccount===true))||cycle.month<t.m||cycle.month>t.mEnd))throw Error("Confira o pagador e o período da saída original.");
    if(date(command.date||t?.date||cycle.date)>day)throw Error("O pagamento original não pode ter data futura.");
    if(t&&d.cycles.some(c=>!c.superseded&&c.funded&&c.sourceTxnId===t.id&&c.month===cycle.month))throw Error("Despesa já vinculada neste mês.");
    cycle.funded=true;cycle.fundedDate=t?.date||date(command.date||cycle.date);cycle.sourceTxnId=t?.id||cycle.sourceTxnId;result=cycle;break;
   }
   case "linkOriginal":{
    const cycle=d.cycles.find(c=>c.id===command.cycleId&&!c.superseded),t=transactions.find(t=>t.id===command.txnId);
    if(!cycle||!cycle.funded||(cycle.payerId!=="self"&&!d.participants.some(p=>p.id===cycle.payerId&&p.jointAccount===true))||!t||t.ignored||t.direction!=="outgoing"||t.cents!==cycle.total)throw Error("Confira o pagamento original e seu valor.");
    if(cycle.month<t.m||cycle.month>t.mEnd)throw Error("A saída original não pertence ao período do ciclo.");
    if(d.cycles.some(c=>c.id!==cycle.id&&!c.superseded&&c.funded&&c.sourceTxnId===t.id&&c.month===cycle.month))throw Error("Pagamento original já utilizado neste mês.");cycle.sourceTxnId=t.id;cycle.fundedDate=t.date;result=cycle;break;
   }
   case "receipt":result=confirm(d,command,transactions,false,day);break;
   case "correct":{
    const old=d.receipts.find(r=>r.id===command.id&&!r.reversed);if(!old)throw Error("Recebimento ausente.");old.reversed=true;old.reversedReason=text(command.reason||"Correção confirmada",300);if(old.txnId&&!d.blockedMatches.includes(old.txnId))d.blockedMatches.push(old.txnId);
    result=confirm(d,{...command,txnId:command.txnId??old.txnId},transactions,false,day);result.corrects=old.id;break;
   }
   case "reverse":{
    const r=d.receipts.find(r=>r.id===command.id&&!r.reversed);if(!r)throw Error("Recebimento já revertido ou ausente.");r.reversed=true;r.reversedReason=text(command.reason||"Reversão confirmada",300);r.reversedAt=new Date().toISOString();if(r.txnId&&!d.blockedMatches.includes(r.txnId))d.blockedMatches.push(r.txnId);result=r;break;
   }
   case "attach":{
    const r=d.receipts.find(r=>r.id===command.id&&!r.reversed&&!r.txnId),t=transactions.find(t=>t.id===command.txnId);if(!r||!t||t.ignored||t.direction!==r.direction||used(d,t.key)+r.amount>t.cents)throw Error("Confira o recebimento manual e o extrato.");
    r.txnId=t.id;r.txnKey=t.key;r.date=t.date;r.transactionFingerprint=fingerprint(t);result=r;break;
   }
   case "waive":{
    const q=charges(d,day).find(q=>q.id===command.chargeId);if(!q||!q.remaining)throw Error("Cobrança sem saldo pendente.");const row={id:uid(),chargeId:q.id,cents:q.remaining,reason:text(command.reason,300),created:new Date().toISOString(),reversed:false};d.waivers.push(row);result=row;break;
   }
   case "unwaive":{const w=d.waivers.find(w=>w.id===command.id&&!w.reversed);if(!w)throw Error("Dispensa ausente.");w.reversed=true;result=w;break;}
   case "reject":{const row=d.candidates.find(c=>c.id===command.id);if(!row)throw Error("Sugestão ausente.");d.blockedMatches.push("reject:"+row.txnId);d.candidates=d.candidates.filter(c=>c.txnId!==row.txnId);result={rejected:true};break;}
   case "reconcile":reconcile(d,transactions,day,options.learned||[]);result={candidates:d.candidates.length};break;
   default:throw Error("Operação de compartilhamento inválida.");
  }
  if(command.learnAlias){const p=d.participants.find(p=>p.id===command.personId),alias=text(command.learnAlias,100);if(!p||p.id==="self"||norm(alias).length<3)throw Error("Confira o pagador a aprender.");if(!p.aliases.includes(alias)){if(p.aliases.length>=20)throw Error("Limite de aliases atingido.");p.aliases.push(alias);}}
  checkReceipts(d,transactions);
  const openIds=new Map(charges(d,day).map(q=>[q.id,q.remaining]));d.candidates=d.candidates.filter(c=>c.allocations.every(a=>(openIds.get(a.chargeId)||0)>=a.cents));
  d.revision++;d.audit.push({id:uid(),commandId:command.commandId||null,action:command.action,reference:result?.id||command.id||null,date:new Date().toISOString(),details:clone({result,reason:command.reason||null})});
  if(d.audit.length>10000)throw Error("Limite de histórico atingido; exporte os dados antes de continuar.");const next={sharing:d};validate(next);state.sharing=d;return result;
 }
 function fingerprint(t){return JSON.stringify([t.date,t.cents,t.direction,t.transactionId,t.payer,t.description]);}
 function checkReceipts(d,transactions){for(const r of d.receipts.filter(r=>!r.reversed&&r.txnId)){const t=transactions.find(t=>t.id===r.txnId);r.needsReview=!t||t.ignored||fingerprint(t)!==r.transactionFingerprint||used(d,t.key)>t.cents;}return d;}
 function adjustItems(state,items,raw){
  const originals=new Map(raw.map(i=>[i.id,i])),links=new Map((state.familyCashLinks||[]).filter(l=>{const i=originals.get(l.txnId);return i&&!i.ign&&fingerprint(transaction(i))===l.fingerprint;}).map(l=>[l.txnId,l]));
  if(links.size)items=items.map(i=>links.has(i.allocationSource||i.id)?{...i,ign:true,familyCashTransfer:true}:i);
  const costs=(state.familyCashCosts||[]).filter(c=>Number.isSafeInteger(c.cents)&&c.cents>=0&&!items.some(i=>i.id===c.id));if(costs.length)items=[...items,...costs.map(c=>({id:c.id,date:new Date(c.date+'T12:00:00'),desc:c.title,val:c.cents/100,tipo:'Saída',cat:c.category,sub:'',kind:'family-cash',cardKey:'Caixa conjunto',n:1,N:1,m:month(c.date),mEnd:month(c.date),ign:false,familyCashCost:true}))];
  if(!state.sharing)return items;const d=clone(state.sharing);ensure(d,month(today())+12);const tx=raw.map(transaction);checkReceipts(d,tx);
  const all=charges(d),receipts=d.receipts.filter(r=>!r.reversed&&!r.needsReview),originalIds=new Set(d.cycles.filter(c=>!c.superseded&&c.sourceTxnId).map(c=>c.sourceTxnId)),result=items.map(i=>({...i,sharingOriginal:originalIds.has(i.allocationSource||i.id)}));
  for(const cycle of d.cycles.filter(c=>!c.superseded&&c.funded&&c.payerId==="self"&&!c.sourceTxnId))result.push({id:"sharing:expense:"+cycle.id,desc:d.expenses.find(e=>e.id===cycle.expenseId)?.title||"Despesa compartilhada",date:new Date((cycle.fundedDate||cycle.date)+"T12:00:00"),val:cycle.total/100,tipo:"Saída",cat:cycle.category,sub:"",kind:"sharing",sharingOriginal:true,cardKey:"Compartilhamentos",n:1,N:1,m:cycle.month,mEnd:cycle.month,ign:false});
  for(const receipt of receipts){
   if(receipt.direction==="external")continue;
   if(receipt.txnId){
    const targets=result.filter(i=>(i.id===receipt.txnId||i.allocationSource===receipt.txnId)&&i.val>0&&!i.ign);
    if(targets.length){const cuts=targets.length===1?[{personId:"0",cents:receipt.amount}]:divide(receipt.amount,targets.map((i,n)=>({personId:String(n),value:Math.round(i.val*100)})),"weights");for(const cut of cuts){const i=targets[Number(cut.personId)];i.val=Math.round(i.val*100-cut.cents)/100;i.recoveryLinked=true;if(Math.abs(i.val)<0.00001)i.ign=true;}}
   }
   for(const allocation of receipt.allocations){
    const charge=all.find(q=>q.id===allocation.chargeId),cycle=d.cycles.find(c=>c.id===charge?.cycleId);if(!cycle)continue;
    const sourceParts=cycle.sourceTxnId?items.filter(i=>i.id===cycle.sourceTxnId||i.allocationSource===cycle.sourceTxnId).filter(i=>i.val>0):[];
    const parts=sourceParts.length>=2?divide(allocation.cents,sourceParts.map((i,n)=>({personId:String(n),value:Math.round(i.val*100)})),"weights").map(p=>({cat:sourceParts[Number(p.personId)].cat,sub:sourceParts[Number(p.personId)].sub,cents:p.cents})):[{cat:cycle.category,sub:"",cents:allocation.cents}];
    for(let n=0;n<parts.length;n++)result.push({id:"sharing:recovery:"+receipt.id+":"+allocation.chargeId+":"+n,desc:(receipt.direction==="incoming"?"Recuperação de despesa: ":"Pagamento de participação: ")+d.expenses.find(e=>e.id===cycle.expenseId)?.title,date:new Date(receipt.date+"T12:00:00"),val:(receipt.direction==="incoming"?-1:1)*parts[n].cents/100,tipo:"Saída",cat:parts[n].cat,sub:parts[n].sub||"",kind:"sharing",recovery:receipt.direction==="incoming",sharingSettlement:true,cardKey:"Compartilhamentos",n:1,N:1,m:month(receipt.date),mEnd:month(receipt.date),ign:false});
   }
  }return result;
 }
 function statement(state,raw,personId,options={}){const view=summary(state,raw,{...options,personId}),person=view.participants.find(p=>p.id===personId);if(!person)throw Error("Participante ausente.");const rows=view.charges;return {person,rows,received:rows.reduce((s,q)=>s+q.received,0),pending:rows.reduce((s,q)=>s+q.remaining,0),monthly:[...new Set(rows.map(q=>q.month))].sort().map(m=>({month:m,due:rows.filter(q=>q.month===m).reduce((s,q)=>s+q.amount,0),received:rows.filter(q=>q.month===m).reduce((s,q)=>s+q.received,0),pending:rows.filter(q=>q.month===m).reduce((s,q)=>s+q.remaining,0)})),message:"Olá, "+person.name+"! No controle de despesas compartilhadas, há R$ "+(rows.reduce((s,q)=>s+q.remaining,0)/100).toFixed(2).replace(".",",")+" pendentes. Podemos conferir os pagamentos? Esta mensagem depende da conferência dos extratos."};}
 function conversation(state,raw,query,options={}){
  if(!/compartilh|(?:quem|quanto).*(?:deve|pagou)|reembolso|recebimentos?.*(?:pessoa|assinatura)|assinatura.*(?:divid|parte)/i.test(query))return null;
  const data=summary(state,raw,options),words=" "+norm(query)+" ",people=data.participants.filter(p=>p.id!=="self"),matches=people.filter(p=>[p.name,...p.aliases].some(a=>words.includes(" "+norm(a)+" "))),first=people.filter(p=>words.includes(" "+norm(p.name).split(" ")[0]+" ")),person=matches.length===1?matches[0]:first.length===1?first[0]:null;
  const rows=data.charges.filter(q=>person?q.personId===person.id:q.direction==="incoming"),pending=rows.reduce((s,q)=>s+q.remaining,0),money=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
  return {message:(person?"As participações de "+person.name+" têm ":"Há ")+money.format(pending/100)+" pendentes nos ciclos do período selecionado. Confira a atualização dos extratos antes de cobrar.",sharing:data.totals,participations:rows.map(q=>({name:data.participants.find(p=>p.id===q.personId)?.name,description:data.expenses.find(e=>e.id===q.expenseId)?.title,deadline:q.due,amount:q.amount,received:q.received,remaining:q.remaining,status:q.status})),lastImport:state.lastStatementImport||null,coverage:data.coverage};
 }
 function bankRows(rows,name){
  if(!Array.isArray(rows)||rows.length<2)return null;const headers=rows[0].map(norm),column=names=>headers.findIndex(h=>names.includes(h));
  const dc=column(["data","date","data da transacao"]),description=column(["descricao","description","historico","memo"]),amount=column(["valor","amount"]),type=column(["tipo","natureza","direction","credito debito"]),credit=column(["credito","credit"]),debit=column(["debito","debit"]),payer=column(["pagador","payer","nome do pagador","nome"]),id=column(["identificador","id","transaction id","e2eid","fitid"]);
  if(dc<0||description<0||!(amount>=0&&type>=0||credit>=0&&debit>=0))return null;
  function number(value){if(typeof value==="number"){if(!Number.isFinite(value)||Math.abs(value)>1e10)throw Error("Valor de extrato inválido.");return Math.round(value*100);}let t=String(value||"0").replace(/R\$/g,"").replace(/\s/g,"");if(t.includes(","))t=t.replace(/\./g,"").replace(",",".");if(!/^-?\d+(?:\.\d{1,2})?$/.test(t))throw Error("Valor de extrato inválido.");if(Math.abs(Number(t))>1e10)throw Error("Valor de extrato inválido.");return Math.round(Number(t)*100);}
  const entries=[];
  for(const row of rows.slice(1).filter(r=>r.some(c=>String(c).trim()))){
   const v=String(row[dc]||"").trim(),when=/^\d{2}\/\d{2}\/20\d{2}$/.test(v)?v.slice(6)+"-"+v.slice(3,5)+"-"+v.slice(0,2):v.slice(0,10);date(when);
   let cents;if(type>=0){const flow=norm(row[type]);if(!["entrada","credito","recebimento","credit","saida","debito","pagamento","debit"].includes(flow))throw Error("Tipo de movimentação bancária inválido.");cents=Math.abs(number(row[amount]))*(["entrada","credito","recebimento","credit"].includes(flow)?1:-1);}else cents=number(row[credit])-number(row[debit]);
   entries.push({day:when,amount:cents,description:String(row[description]||"Movimentação bancária").slice(0,300),payer:payer>=0?String(row[payer]||"").slice(0,100):"",fitid:id>=0?String(row[id]||"").slice(0,150):"",type:cents>0?"CREDIT":"DEBIT"});
  }
  const accountColumn=column(["conta","account","numero da conta"]),bankColumn=column(["banco","bank"]),accountValues=accountColumn>=0?[...new Set(rows.slice(1).filter(r=>r.some(c=>String(c).trim())).map(r=>String(r[accountColumn]||"").trim()))]:[],bankValues=bankColumn>=0?[...new Set(rows.slice(1).filter(r=>r.some(c=>String(c).trim())).map(r=>String(r[bankColumn]||"").trim()))]:[];
  if(accountValues.length>1||bankValues.length>1)throw Error("Importe uma conta e um banco por arquivo.");
  return {card:false,explicitAccount:accountValues[0]||"",account:accountValues[0]||"csv:"+String(name).replace(/20\d{2}[-_]\d{2}(?:[-_]\d{2})?/g,"").replace(/\.(csv|xlsx|xls)$/i,""),bank:bankValues[0]||"Extrato CSV",entries};
 }
 function validate(state){
  const d=state.sharing;if(d===undefined)return true;if(!d||d.schema!==1||!Number.isSafeInteger(d.revision)||d.revision<0)throw Error("Compartilhamentos incompatíveis.");
  for(const [key,limit] of [["participants",200],["expenses",200],["cycles",10000],["receipts",10000],["waivers",10000],["candidates",200],["audit",10000],["blockedMatches",10000]])if(!Array.isArray(d[key])||d[key].length>limit)throw Error("Lista de compartilhamentos inválida: "+key);
  const ids=new Set();for(const p of d.participants){text(p.id,100);text(p.name,100);if(p.jointAccount!==undefined&&(typeof p.jointAccount!=='boolean'||p.jointAccount&&!/^cash_[a-f0-9]{32}$/.test(p.id)))throw Error('Conta conjunta inválida.');if(ids.has(p.id)||!Array.isArray(p.aliases)||p.aliases.length>20)throw Error("Participantes inválidos.");ids.add(p.id);for(const a of p.aliases)text(a,100);}if(!ids.has("self"))throw Error("Sua participação está ausente.");
  const expenses=new Set();for(const e of d.expenses){if(expenses.has(e.id)||!e.versions?.length||e.versions.length>200)throw Error("Versões de despesa inválidas.");expenses.add(text(e.id,100));text(e.title,100);if(e.cancelFrom)date(e.cancelFrom);let last="";for(const v of e.versions){date(v.effectiveFrom);if(v.effectiveFrom<=last)throw Error("Vigências fora de ordem.");last=v.effectiveFrom;version(d,v,v.effectiveFrom);}}
  const cycles=new Set(),obligations=new Map();for(const c of d.cycles){if(cycles.has(c.id)||!expenses.has(c.expenseId)||!ids.has(c.payerId)||!Array.isArray(c.shares)||c.shares.length>20||new Set(c.shares.map(p=>p.personId)).size!==c.shares.length)throw Error("Ciclo inválido.");date(c.date);if(c.month!==month(c.date))throw Error("Competência inválida.");money(c.total);if(c.shares.reduce((s,p)=>s+money(p.cents),0)!==c.total)throw Error("Divisão do ciclo inconsistente.");cycles.add(c.id);for(const p of c.shares){if(!ids.has(p.personId))throw Error("Pessoa do ciclo ausente.");date(p.due);if(p.personId!==c.payerId&&!d.participants.some(a=>a.id===c.payerId&&a.jointAccount===true))obligations.set(c.id+":"+p.personId,{amount:p.cents,active:!c.superseded,used:0});}}
  const receipts=new Set();for(const r of d.receipts){if(receipts.has(r.id)||!Array.isArray(r.allocations)||r.allocations.length<1||r.allocations.length>100)throw Error("Recebimento inválido.");receipts.add(r.id);date(r.date);if(r.allocations.reduce((s,a)=>s+money(a.cents),0)!==money(r.amount))throw Error("Recebimento inconsistente.");for(const a of r.allocations){const q=obligations.get(a.chargeId);if(!q||!r.reversed&&!q.active)throw Error("Cobrança do recebimento ausente.");if(!r.reversed)q.used+=a.cents;}}
  for(const w of d.waivers){const q=obligations.get(w.chargeId);if(!q)throw Error("Cobrança da dispensa ausente.");if(!w.reversed)q.used+=money(w.cents);}if([...obligations.values()].some(q=>q.used>q.amount))throw Error("Valor recebido e dispensado supera a participação.");return true;
 }
 return {init,divide,ensure,charges,summary,mutate,transaction,adjustItems,statement,checkReceipts,month,iso,today,norm,date,fingerprint,bankRows,validate,conversation};
});
