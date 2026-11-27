const core = require("./core.cjs");
const {randomUUID} = require("node:crypto");
const names = ["Coordenador","Importação","Classificação","Auditoria","Economia","Planejamento","Previsão","Investimentos","Metas","Pesquisa de preços","Relatórios","Secretário"];
const cents = n => Math.round((n || 0)*100);
function initial() {
  return {schema:1,rev:0,state:core.blank(),jobs:[],files:{},lastImport:null,drive:{enabled:false,failures:0,nextRetry:0},learning:{paused:false,mode:"híbrido",events:[],knowledge:[],cursor:0},agents:names.map((name,i)=>({id:i+1,name,paused:false,last:null})),alerts:[]};
}
function analyze(v,id,month) {
  const m = Number.isInteger(month)?month:core.monthIndex(new Date());
  const s = core.snapshot(v.state,m);
  const list = s.items.filter(i=>!i.ign && i.m<=m && i.mEnd>=m);
  const total = type => list.filter(i=>(i.tipo==="Entrada")===type).reduce((a,i)=>a+cents(i.val),0);
  const summary = {month:m,income:total(true),expenses:total(false),source:"Lançamentos importados e manuais",lastImport:v.lastImport};
  switch(id) {
    case 1: return {...summary,balance:summary.income-summary.expenses};
    case 3: return {review:list.filter(i=>["padrao","palpite"].includes(i.how)&&!i.edited).map(i=>({id:i.id,description:i.desc,category:i.cat,confidence:i.how==="palpite"?0.5:0}))};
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
      return {duplicates:[...groups.values()].filter(g=>g.length>1),anomalies,transfers,refunds:s.items.filter(i=>i.est).map(i=>({id:i.id,status:i.est})),errors:s.info.filter(i=>i.erro),action:"Revisar suspeitas antes de alterar registros"};
    }
    case 5: {
      const protectedCategories=(v.learning?.knowledge||[]).filter(k=>k.status==="ativo"&&k.explicit&&k.key.startsWith("protected:")&&k.value===true).map(k=>k.key.slice(10));
      const allowed=row=>!protectedCategories.includes(row.cat);
      return {protectedCategories,subscriptions:s.economy.ass.filter(allowed),smallPurchases:s.economy.peq.filter(allowed),increases:s.economy.subiu.filter(allowed),avoidable:s.economy.evit.filter(allowed).map(i=>({description:i.desc,cents:cents(i.val)}))};}
    case 6: {
      const today=require("./calendar.cjs").dateToday();
      const current=Number(today.slice(0,4))*12+Number(today.slice(5,7))-1;
      const days=new Date(Math.floor(m/12),m%12+1,0).getDate();
      const remainingDays=m===current?days-Number(today.slice(-2))+1:days;
      const available=cents(s.budget.base)-total(false);
      return {base:cents(s.budget.base),remaining:available,dailyLimit:Math.max(0,Math.floor(available/remainingDays)),groups:Object.fromEntries(Object.entries(s.budget.v).map(([k,v])=>[k,cents(v)])),percentages:s.budget.P,limits:v.state.orc||{},coverage:"Disponibilidade calculada com a renda informada ou importada e os gastos conhecidos."};
    }
    case 7: {
      const history=[m-3,m-2,m-1].map(month=>{
        const entries=s.items.filter(i=>!i.ign&&i.m===month);
        return {month,count:entries.length,expenses:entries.filter(i=>i.tipo!=="Entrada").reduce((sum,i)=>sum+cents(i.val),0),income:entries.filter(i=>i.tipo==="Entrada").reduce((sum,i)=>sum+cents(i.val),0)};
      });
      const complete=history.every(row=>row.count>0);
      const average=complete?Math.round(history.reduce((sum,row)=>sum+row.expenses,0)/3):null;
      const observedIncome=complete&&history.some(row=>row.income>0)?Math.round(history.reduce((sum,row)=>sum+row.income,0)/3):null;
      return {history,projection:Array.from({length:12},(_,n)=>{
        const committed=s.items.filter(i=>!i.ign&&i.tipo!=="Entrada"&&i.m<=m+n+1&&i.mEnd>=m+n+1).reduce((a,i)=>a+cents(i.val),0);
        const estimated=average===null?null:Math.max(committed,average);
        return {month:m+n+1,committed,estimatedExpenses:estimated,income:observedIncome,optimistic:estimated===null?null:Math.max(committed,Math.round(estimated*0.9)),conservative:estimated===null?null:Math.round(estimated*1.1),remaining:estimated===null||observedIncome===null?null:observedIncome-estimated};
      }),coverage:"Parcelas conhecidas e cenários heurísticos de despesas com variação de 10%, quando existem três meses de histórico. Receitas ausentes e cobertura incompleta são lacunas. Não representa saldo bancário disponível."};
    }
    case 8: {
      const previous=core.snapshot(v.state,m-1);
      const types=new Map();
      for(const holding of s.holdings)types.set(holding.type,(types.get(holding.type)||0)+cents(holding.val));
      const total=cents(s.investments),before=cents(previous.investments),contributions=cents(s.contributions);
      return {total,contributions,variation:total-before,estimatedReturn:total-before-contributions,distribution:[...types].map(([type,value])=>({type,cents:value,percentage:total?Math.round(value/total*10000)/100:null})),holdings:s.holdings,limitation:"Variação calculada pelos valores informados. O rendimento estimado exige conferir aportes, resgates, taxas e cobertura. Impostos exigem dados e regras verificados."};
    }
    case 9: return {goals:Object.entries(v.state.alvos||{}).map(([name,g])=>{const saved=s.holdings.filter(i=>i.goal===name).reduce((a,i)=>a+cents(i.val),0);return {name,target:cents(g.alvo),saved,remaining:Math.max(0,cents(g.alvo)-saved),deadline:g.prazo||null,monthlyContribution:g.prazo?Math.ceil(Math.max(0,cents(g.alvo)-saved)/Math.max(1,Number(g.prazo.slice(0,4))*12+Number(g.prazo.slice(5,7))-1-m)):null};})};
    case 10: return {status:"indisponível",reason:"Consulta pública de preços ainda não integrada."};
    case 11: return {...summary,categories:Object.entries(list.filter(i=>i.tipo!=="Entrada").reduce((a,i)=>{a[i.cat]=(a[i.cat]||0)+cents(i.val);return a;},{})).map(([name,cents])=>({name,cents}))};
    case 12: return {alerts:require("./calendar.cjs").alerts(v)};
    default: throw Error("Agente inválido.");
  }
}
function createEngine(store) {
  const active=new Map();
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
    while(active.size<max){
      const job=store.read().jobs.find(j=>j.status==="fila"&&(!limits.deferHeavy||![2,11].includes(j.agent))&&!store.read().agents.find(a=>a.id===j.agent)?.paused);
      if(!job)break;
      const controller=new AbortController();
      active.set(job.id,controller);
      store.update(v=>{v.jobs.find(j=>j.id===job.id).status="executando";});
      execute(job,controller).finally(()=>{active.delete(job.id);setImmediate(drain);});
    }
  }
  async function execute(job,controller){
    try{
      await new Promise(resolve=>setImmediate(resolve));
      if(controller.signal.aborted)throw Error("Tarefa cancelada.");
      let v=store.read();
      const custom=job.customId?v.custom.find(c=>c.id===job.customId):null;
      if(job.customId&&!custom)throw Error("Agente personalizado excluído.");
      if(custom?.category){
        const snapshot=core.snapshot(v.state,job.month);
        v={...v,state:{...v.state,arquivos:[],edicoes:{},manuais:snapshot.items.filter(i=>!i.ign&&i.cat===custom.category).map(i=>({id:i.id,date:core.isoD(i.date),desc:i.desc,val:i.val,cat:i.cat,sub:i.sub,tipo:i.tipo,meio:i.cardKey,parc:i.N}))}};
      }
      const output=job.agent===2?await require("./drive.cjs").sync(store,controller.signal):job.agent===10?await require("./prices.cjs").research(job.product,controller.signal):analyze(v,job.agent,job.month);
      if(controller.signal.aborted)return;
      store.update(v=>{
        Object.assign(v.jobs.find(j=>j.id===job.id),{status:"concluído",output,finished:new Date().toISOString()});
        v.agents.find(a=>a.id===job.agent).last=new Date().toISOString();
        if(custom){const c=v.custom.find(c=>c.id===custom.id);if(c)c.last=Date.now();}
        if(job.agent===12)v.alerts=output.alerts;
      });
      if(job.agent===2){enqueue(3,job.month);enqueue(4,job.month);}
    }catch(error){
      store.update(v=>Object.assign(v.jobs.find(j=>j.id===job.id),{status:controller.signal.aborted?"cancelado":"erro",error:error.message}));
    }
  }
  function enqueue(agent,month,customId,product){
    if(agent===10)product=require("./prices.cjs").productName(product);
    if(!Number.isInteger(agent)||agent<1||agent>12)throw Error("Agente inválido.");
    if(month!==undefined&&(!Number.isInteger(month)||month<22800||month>26400))throw Error("Mês inválido.");
    const id=store.update(v=>{
      if(v.agents[agent-1].paused)throw Error("Agente pausado.");
      const previous=v.jobs.find(j=>j.agent===agent&&j.month===month&&j.customId===customId&&j.product===product&&["fila","executando"].includes(j.status));
      if(previous)return previous.id;
      const job={id:randomUUID(),agent,month,customId,product,status:"fila",created:new Date().toISOString()};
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
  function tick(){
    const v=store.read(),now=Date.now();
    for(const agent of v.agents){
      if(agent.paused||agent.id===10||agent.id===2)continue;
      const minutes=agent.minutes||(agent.id===12?1440:0);
      if(minutes&&now-Date.parse(agent.last||"1970-01-01")>=minutes*60000)enqueue(agent.id);
    }
    for(const c of v.custom)if(!c.paused&&c.minutes&&now-(c.last||0)>=c.minutes*60000&&!v.agents[c.task-1].paused)enqueue(c.task,undefined,c.id);
    drain();
  }
  return {enqueue,cancel,tick};
}
module.exports={initial,analyze,createEngine};
