const core = require("./core.cjs");
const {randomUUID} = require("node:crypto");
const names = ["Coordenador","Importação","Classificação","Auditoria","Economia","Planejamento","Previsão","Investimentos","Metas","Pesquisa de preços","Relatórios","Secretário"];
const cents = n => Math.round((n || 0)*100);
function initial() {
  return {schema:1,rev:0,state:core.blank(),jobs:[],files:{},lastImport:null,drive:{enabled:false,failures:0,nextRetry:0},learning:{paused:false,mode:"híbrido",events:[],knowledge:[],cursor:0},agents:names.map((name,i)=>({id:i+1,name,paused:false,last:null})),alerts:[]};
}
function analyzeBase(v,id,month) {
  const m = Number.isInteger(month)?month:core.monthIndex(new Date());
  const s = core.snapshot(v.state,m);
  const list = s.items.filter(i=>!i.ign && i.m<=m && i.mEnd>=m);
  const total = type => list.filter(i=>(i.tipo==="Entrada")===type).reduce((a,i)=>a+cents(i.val),0);
  const summary = {month:m,income:total(true),expenses:total(false),source:"Lançamentos importados e manuais",lastImport:v.lastImport};
  switch(id) {
    case 1: return {...summary,balance:summary.income-summary.expenses,knowledgeUsed:require("./knowledge.cjs").evidence(v,1),plan:require("./coordinator.cjs").taskPlan(v),quality:{evaluated:(v.jobs||[]).filter(j=>j.status==="concluído").length,failed:(v.jobs||[]).filter(j=>j.status==="erro").length},system:{pending:(v.jobs||[]).filter(j=>["fila","executando"].includes(j.status)).length,errors:(v.jobs||[]).filter(j=>j.status==="erro").length}};
    case 2: return {files:Object.values(v.files||{}).map(({candidate,...file})=>file),lastImport:v.lastImport,enabled:!!v.drive.enabled,message:"Execute a sincronização para ler a pasta configurada. A consulta não acessa arquivos externos."};
    case 3: {
      const rules=require("./knowledge.cjs").relevant(v,3).filter(k=>k.key.startsWith("category:"));
      const merchants=new Map();
      for(const i of s.items.filter(i=>!i.ign&&i.m<=m&&i.N<=1)){const key=core.merchant(i.desc);const observations=merchants.get(key)||[];observations.push({month:i.m,cents:cents(i.val)});merchants.set(key,observations);}
      const pattern=i=>{const rows=merchants.get(core.merchant(i.desc))||[],months=new Set(rows.map(r=>r.month)).size,values=rows.map(r=>r.cents),average=values.length?values.reduce((a,b)=>a+b,0)/values.length:0;return {months,variationCoefficient:average?Math.sqrt(values.reduce((a,n)=>a+(n-average)**2,0)/values.length)/average:null};};
      const classified=list.map(i=>({id:i.id,merchant:core.merchant(i.desc),company:require("../src/companies.js").identity(i.desc,v.state,i.cat),flow:i.tipo==="Entrada"?"receita":"despesa",payment:/\bpix\b/i.test(i.desc)?"Pix":i.meio||i.cardKey,
        frequency:pattern(i).months>=3?(pattern(i).variationCoefficient<=0.1?"fixa observada":"recorrente variável"):i.N>1?"parcelada":"variável ou histórico insuficiente",person:(v.state.cartoes[i.cardKey]||{}).resp||null,
        pattern:pattern(i),household:(v.state.cartoes[i.cardKey]||{}).resp?"responsável declarado":"sem responsável declarado",category:i.cat,confidence:i.edited||i.how==="regra"?1:i.how==="palavra"?0.8:i.how==="palpite"?0.5:0}));
      return {classified,possibleRecoveries:s.rawItems.filter(i=>!i.ign&&i.m===m&&require('./context-questions.cjs').refund(v,i)?.choice==='yes').map(i=>({id:i.id,description:i.desc,cents:cents(i.val),requiresDestination:true,source:'Reembolso declarado; vincule à despesa antes de alterar o orçamento'})),review:list.filter(i=>["padrao","palpite"].includes(i.how)&&!i.edited).map(i=>{
        const learned=rules.find(k=>i.desc.toLowerCase().includes((k.value?.merchant||k.key.slice(9)).toLowerCase()));
        return {id:i.id,description:i.desc,category:i.cat,suggested:learned?.value?.target||null,confidence:learned?learned.confidence:i.how==="palpite"?0.5:0,evidence:learned?.evidence||[]};
      })};
    }
    case 4: {
      const auditList=s.rawItems.filter(i=>!i.ign&&i.m<=m&&i.mEnd>=m);
      const groups=new Map();
      for(const i of auditList){const key=[core.isoD(i.date),i.desc,cents(i.val)].join("|");groups.set(key,[...(groups.get(key)||[]),i.id]);}
      const byCategory=new Map();
      for(const item of s.items.filter(i=>!i.ign&&i.tipo!=="Entrada"&&i.m<m&&i.m>=m-3)){
        const values=byCategory.get(item.cat)||[];values.push(cents(item.val));byCategory.set(item.cat,values);
      }
      const anomalies=auditList.filter(i=>i.tipo!=="Entrada").flatMap(item=>{
        const values=byCategory.get(item.cat)||[];
        if(values.length<5)return [];
        const ordered=[...values].sort((a,b)=>a-b),median=ordered[Math.floor(ordered.length/2)];
        return cents(item.val)>Math.max(50000,median*3)?[{id:item.id,description:item.desc,cents:cents(item.val),median,category:item.cat,evidence:values.length}]:[];
      });
      const incoming=new Map();
      for(const item of auditList.filter(i=>i.kind==="extrato"&&i.tipo==="Entrada")){
        const key=cents(item.val),bucket=incoming.get(key)||[];bucket.push(item);incoming.set(key,bucket);
      }
      const transfers=[];
      for(const item of auditList.filter(i=>i.kind==="extrato"&&i.tipo!=="Entrada")){
        for(const counterpart of incoming.get(cents(item.val))||[]){
          if(item.file!==counterpart.file&&Math.abs(item.date-counterpart.date)<=2*86400000)transfers.push({ids:[item.id,counterpart.id],cents:cents(item.val),status:"revisão"});
          if(transfers.length>=100)break;
        }
        if(transfers.length>=100)break;
      }
      const suspectedDuplicates=[...groups.values()].filter(g=>g.length>1).map(ids=>({ids,reference:"duplicate:"+require("node:crypto").createHash("sha256").update(JSON.stringify(ids)).digest("hex")}));
      const filteredDuplicates=suspectedDuplicates.filter(group=>!require("./knowledge.cjs").rejected(v,group.reference,String(m)));
      const filteredAnomalies=anomalies.map(item=>({...item,reference:"anomaly:"+require("node:crypto").createHash("sha256").update(item.id).digest("hex")})).filter(item=>!require("./knowledge.cjs").rejected(v,item.reference,String(m))&&!require("./context-questions.cjs").exception(v)(item));
      return {...require("./audit.cjs").checks(v,s,m),duplicateReviews:filteredDuplicates,duplicates:filteredDuplicates.map(g=>g.ids),anomalies:filteredAnomalies,suppressed:suspectedDuplicates.length-filteredDuplicates.length+anomalies.length-filteredAnomalies.length,transfers,refunds:s.items.filter(i=>i.est).map(i=>({id:i.id,status:i.est})),fees:auditList.filter(i=>/juros|multa|tarifa|anuidade|encargo|iof/i.test(i.desc)).map(i=>({id:i.id,description:i.desc,cents:cents(i.val)})),errors:s.info.filter(i=>i.erro),action:"Revisar suspeitas antes de alterar registros"};
    }
    case 5: return require("./insights.cjs").economy(v,s,m);
    case 6: return require("./insights.cjs").planning(v,s,m);
    case 7: return require("./forecast.cjs").project(v,m);
    case 8: {
      const previous=core.snapshot(v.state,m-1);
      const types=new Map();
      for(const holding of s.holdings)types.set(holding.type,(types.get(holding.type)||0)+cents(holding.val));
      const positive=s.holdings.filter(h=>h.val>0),positiveTotal=positive.reduce((sum,h)=>sum+cents(h.val),0);
      const concentration=positive.map(h=>({name:h.name,percentage:positiveTotal?Math.round(cents(h.val)/positiveTotal*10000)/100:null})).sort((a,b)=>b.percentage-a.percentage);
      const liquidity=s.holdings.map(h=>({name:h.name,liquidityDays:h.liquidityDays,maturity:h.maturity,declaredRisk:h.declaredRisk}));
      const riskPreference=require("./knowledge.cjs").value(v,8,"preference:risk",null),liquidityPreference=require("./knowledge.cjs").value(v,8,"investment:liquidity-days",null);
      const nearTerm=require("./journey.cjs").answer(v,8,"investimentos05"),lossResponse=require("./journey.cjs").answer(v,8,"investimentos06");
      const suitability=s.holdings.flatMap(h=>{
        const reasons=[];
        if(nearTerm===true&&h.liquidityDays!==null&&h.liquidityDays>365)reasons.push("Necessidade declarada em até doze meses exige conferir a liquidez.");
        if(lossResponse==="Precisaria resgatar"&&/alto|arrojado/i.test(h.declaredRisk||""))reasons.push("Risco declarado exige revisão diante da intenção de resgatar após uma queda.");
        if(riskPreference==="conservador"&&/alto|arrojado/i.test(h.declaredRisk||""))reasons.push("Risco informado diverge do perfil conservador declarado.");
        if(Number.isInteger(liquidityPreference)&&liquidityPreference>=0&&h.liquidityDays!==null&&h.liquidityDays>liquidityPreference)reasons.push("Prazo de liquidez supera a preferência declarada.");
        return reasons.length?[{name:h.name,reasons}]:[];
      });
      const total=cents(s.investments),before=cents(previous.investments),contributions=cents(s.contributions);
      return {suitability,riskPreference,liquidityPreference,preferences:require("./knowledge.cjs").relevant(v,8).map(k=>({key:k.key,value:k.value})),total,contributions,concentration,liquidity,concentrationIndex:positiveTotal?positive.reduce((sum,h)=>sum+(cents(h.val)/positiveTotal)**2,0):null,variation:total-before,estimatedReturn:total-before-contributions,distribution:[...types].map(([type,value])=>({type,cents:value,percentage:total?Math.round(value/total*10000)/100:null})),holdings:s.holdings,limitation:"Variação calculada pelos valores informados. O rendimento estimado exige conferir aportes, resgates, taxas e cobertura. Impostos exigem dados e regras verificados."};
    }
    case 9: return require("./insights.cjs").goals(v,s,m);
    case 10: return {history:v.priceHistory||[],watches:v.priceWatches||[],coverage:"Histórico observado e ofertas informadas. Use executar para uma consulta pública."};
    case 11: return {...summary,categories:Object.entries(list.filter(i=>i.tipo!=="Entrada").reduce((a,i)=>{a[i.cat]=(a[i.cat]||0)+cents(i.val);return a;},{})).map(([name,cents])=>({name,cents}))};
    case 12: return {alerts:require("./calendar.cjs").alerts(v)};
    default: throw Error("Agente inválido.");
  }
}
function analyze(v,id,month){
  const output=analyzeBase(v,id,month);
  if(v.scope==='family'&&v.familyContext){
    const f=v.familyContext,extra={scope:'family',groupId:f.group.id,cash:f.cash,coverage:f.coverage,incomeComplete:f.incomeComplete};
    if([1,6,11].includes(id))Object.assign(extra,{income:null,declaredIncome:f.incomeDeclared,balance:null,expenses:f.budget.committedExpenses,confirmedPayments:f.budget.confirmedPayments,plannedMargin:f.incomeComplete?f.incomeDeclared-f.budget.committedExpenses:null});
    if([1,4,5,6,12].includes(id))extra.sharing={totals:f.sharing.totals,charges:f.sharing.charges,lastImport:f.lastImport};
    if(id===8)Object.assign(extra,{total:output.holdings.length?output.total:null,estimatedReturn:null,contributions:null,variation:null,limitation:'Somente posições explicitamente compartilhadas. Aportes, resgates e rendimentos não estão integralmente disponíveis.'});
    if(id===9)extra.goals=f.goals;
    if(id===7)Object.assign(extra,{cashProjection:f.cashProjection,memberTransfers:f.memberTransfers,internalTransfersExcludedFromIncome:true});
    if(id===12)extra.alerts=f.memberObligations.map(q=>({id:q.id,date:q.due,title:'Participação compartilhada pendente',message:'Participação compartilhada pendente em '+q.due,cents:q.remaining,priority:q.due<require('./calendar.cjs').dateToday()?'alta':'normal',status:q.status}));
    return {...output,...extra};
  }
  const journey=require('./journey.cjs');if(id===3){output.review=journey.rank(v,3,'habitos01',output.review,r=>r.category+' '+r.description);output.classified=journey.rank(v,3,'habitos01',output.classified,r=>r.category+' '+r.merchant);}if(id===4)output.fees=journey.rank(v,4,'dividas04',output.fees,r=>r.description);if(id===10)output.plannedPurchase=journey.plannedPurchase(v);
  const onboarding=require("./journey.cjs").context(v,id);
  return {...output,...(onboarding?{onboarding}:{}),...([1,3,4,5,6,7,11,12].includes(id)&&v.state.sharing?.expenses.length?{sharing:require("./sharing.cjs").insight(v,id,Number.isInteger(month)?month:core.monthIndex(new Date()))}:{}),knowledgeUsed:require("./knowledge.cjs").evidence(v,id)};
}
function createEngine(store,{pool={active:new Map(),drainers:new Set()},onImport=()=>{},resolveScope=()=>{throw Error("Escopo indisponível.");},beforeScope=()=>{},beforeAnalysis=()=>{}}={}) {
  const active=new Map();
  pool.drainers.add(drain);
  require("./operations.cjs").init(store.read());
  store.update(v=>{
    require("./operations.cjs").init(v);
    for(const j of v.jobs)if(["fila","executando"].includes(j.status)){j.status="erro";j.error="Execução interrompida. Execute novamente.";}
  });
  function drain(){
    const v=store.read();
    const resources=require("./resources.cjs");
    const limits=resources.policy(v.settings,resources.snapshot());
    const max=limits.concurrency;
    while(pool.active.size<max){
      const job=store.read().jobs.find(j=>j.status==="fila"&&(!limits.deferHeavy||![2,11].includes(j.agent))&&!store.read().agents.find(a=>a.id===j.agent)?.paused);
      if(!job)break;
      const controller=new AbortController();
      active.set(job.id,controller);pool.active.set(job.id,controller);
      store.update(v=>{v.jobs.find(j=>j.id===job.id).status="executando";});
      execute(job,controller).finally(()=>{active.delete(job.id);pool.active.delete(job.id);for(const wake of pool.drainers)setImmediate(wake);});
    }
  }
  async function execute(job,controller){
    try{
      await new Promise(resolve=>setImmediate(resolve));
      if(controller.signal.aborted)throw Error("Tarefa cancelada.");
      const started=Date.now();
      if(job.scope)await beforeScope(job.scope,job.agent);else await beforeAnalysis();
      if(job.agent===4&&!job.scope)store.update(v=>require("./sharing.cjs").reconcile(v));
      let v=job.scope?resolveScope(job.scope,job.month??core.monthIndex(new Date())):store.read();
      const custom=job.customId?v.custom.find(c=>c.id===job.customId):null;
      if(job.customId&&!custom)throw Error("Agente personalizado excluído.");
      if(custom?.category){
        v={...v,state:core.subset(v.state,job.month,{category:custom.category})};
      }
      let output=job.agent===2?await require("./drive.cjs").sync(store,controller.signal):job.agent===10?await require("./prices.cjs").research(job.product,controller.signal):analyze(v,job.agent,job.month);
      output={...output,knowledgeUsed:require("./knowledge.cjs").evidence(v,job.agent)};
      if(controller.signal.aborted)return;
      const quality=require("./audit.cjs").validateOutput(output);if(!quality.valid)throw Error("A saída do agente exige revisão: "+quality.issues[0]);
      store.update(v=>{
        if(job.agent===11){const target=job.scope?resolveScope(job.scope,job.month??core.monthIndex(new Date())):v;output.archive=require('./report-schedule.cjs').archive(target,job.month??core.monthIndex(new Date()),job.report||{});if(job.scope){v.reportArchive??=[];v.reportArchive.push({...target.reportArchive.at(-1),familyId:job.scope.familyId});v.reportArchive=v.reportArchive.slice(-10);}}
        if(job.agent===5&&!job.scope){
          v.recommendations||=[];
          for(const recommendation of output.recommendations||[])if(!v.recommendations.some(r=>r.id===recommendation.id&&r.context===recommendation.context))v.recommendations.push({...recommendation,created:new Date().toISOString(),lastImport:v.lastImport});
          v.recommendations=v.recommendations.slice(-1000);
        }
        if(job.agent===10){
          output=require("./market.cjs").record(v,output);
          for(const watch of v.priceWatches||[])if(watch.product===job.product){
            const offer=output.offers.find(o=>o.cents<=watch.maxCents);
            if(offer){v.alerts=v.alerts.filter(a=>a.id!=="price:"+watch.id);v.alerts.push({id:"price:"+watch.id,message:"Preço-alvo encontrado para "+watch.product,date:output.date,priority:"normal",source:offer.source});}
          }
        }
        Object.assign(v.jobs.find(j=>j.id===job.id),{status:"concluído",output,finished:new Date().toISOString()});
        const profile=v.agents.find(a=>a.id===job.agent);
        profile.last=new Date().toISOString();profile.metrics||={completed:0,totalMs:0};profile.metrics.completed++;profile.metrics.totalMs+=Date.now()-started;
        require("./learning.cjs").record(v,{id:"performance:"+job.id,source:"outcomes",agent:job.agent,key:"performance:"+job.agent,value:{completed:profile.metrics.completed,meanDurationMs:Math.round(profile.metrics.totalMs/profile.metrics.completed)},type:"desempenho"});
        if(custom){const c=v.custom.find(c=>c.id===custom.id);if(c)c.last=Date.now();}
        if(job.agent===12&&!job.scope)v.alerts=[...v.alerts.filter(a=>a.id.startsWith("price:")), ...output.alerts];
      });
      if(job.agent===2){try{await onImport();}catch(error){store.update(v=>{v.familySyncError=String(error.message).slice(0,300);});}for(const next of [3,4])if(!store.read().agents[next-1].paused)tryEnqueue(next,job.month);}
      if(job.agent===1&&!job.customId){for(const {agent:next} of output.plan)if(!store.read().agents[next-1].paused)tryEnqueue(next,job.month,undefined,undefined,undefined,job.scope);}
    }catch(error){
      store.update(v=>Object.assign(v.jobs.find(j=>j.id===job.id),{status:controller.signal.aborted?"cancelado":"erro",error:error.message}));
    }
  }
  function enqueue(agent,month,customId,product,report,scope){
    if(scope){if(typeof scope.familyId!=='string'||! /^[a-f0-9-]{36}$/.test(scope.familyId)||[2,10].includes(agent)||customId)throw Error('Escopo de análise inválido.');scope={familyId:scope.familyId};resolveScope(scope,month??core.monthIndex(new Date()));}
    if(report&&(agent!==11||!["month","week","year","custom"].includes(report.period)))throw Error("Agenda de relatório inválida.");
    if(agent===10)product=require("./prices.cjs").productName(product);
    if(!Number.isInteger(agent)||agent<1||agent>12)throw Error("Agente inválido.");
    if(month!==undefined&&(!Number.isInteger(month)||month<22800||month>26400))throw Error("Mês inválido.");
    const id=store.update(v=>{
      if(v.agents[agent-1].paused)throw Error("Agente pausado.");
      const previous=v.jobs.find(j=>j.agent===agent&&j.month===month&&j.customId===customId&&j.scope?.familyId===scope?.familyId&&j.product===product&&JSON.stringify(j.report||{})===JSON.stringify(report||{})&&["fila","executando"].includes(j.status));
      if(previous)return previous.id;
      const job={id:randomUUID(),agent,month,customId,product,report,scope,status:"fila",created:new Date().toISOString()};
      const pending=v.jobs.filter(j=>["fila","executando"].includes(j.status));
      if(pending.length>=50)throw Error("A fila atingiu o limite de 50 tarefas.");
      v.jobs=[...v.jobs.filter(j=>!["fila","executando"].includes(j.status)).slice(-100),...pending,job];
      return job.id;
    });
    setImmediate(drain);return id;
  }
  function cancel(id){
    store.update(v=>{const job=v.jobs.find(j=>j.id===id);if(!job)throw Error("Tarefa ausente.");if(!["fila","executando"].includes(job.status))return;job.status="cancelado";});
    active.get(id)?.abort();
  }
  function tryEnqueue(...args){
    try{return enqueue(...args);}
    catch(error){store.update(v=>{v.schedulerError=error.message;});return null;}
  }
  function tick(){
    store.update(current=>require("./calendar.cjs").deliver(current));
    const v=store.read(),now=Date.now();
    for(const agent of v.agents){
      if(agent.paused||agent.id===10||agent.id===2)continue;
      const minutes=agent.minutes??(agent.id===12?1440:0);
      if(minutes&&now-Date.parse(agent.last||"1970-01-01")>=minutes*60000)tryEnqueue(agent.id);
    }
    for(const schedule of v.reportSchedules||[])if(!schedule.paused&&!v.agents[10].paused&&Date.parse(schedule.nextRun)<=now){
      const scheduled=tryEnqueue(11,undefined,undefined,undefined,{period:schedule.period,category:schedule.category});
      if(scheduled)store.update(current=>{const row=current.reportSchedules.find(r=>r.id===schedule.id);if(row)row.nextRun=require("./report-schedule.cjs").next(row.period);});
    }
    for(const watch of v.priceWatches||[])if(!watch.paused&&!v.agents[9].paused&&now-watch.lastAttempt>=watch.minutes*60000){
      const scheduled=tryEnqueue(10,undefined,undefined,watch.product);
      if(scheduled)store.update(current=>{const row=current.priceWatches.find(w=>w.id===watch.id);if(row)row.lastAttempt=now;});
    }
    for(const c of v.custom)if(!c.paused&&c.minutes&&now-(c.last||0)>=c.minutes*60000&&!v.agents[c.task-1].paused)tryEnqueue(c.task,undefined,c.id);
    drain();
  }
  return {enqueue,cancel,tick,busy:()=>active.size>0||store.read().jobs.some(j=>["fila","executando"].includes(j.status))};
}
module.exports={initial,analyze,createEngine};
