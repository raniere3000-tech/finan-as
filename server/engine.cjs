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
      const groups=new Map();
      for(const i of list){const key=[core.isoD(i.date),i.desc,cents(i.val)].join("|");groups.set(key,[...(groups.get(key)||[]),i.id]);}
      return {duplicates:[...groups.values()].filter(g=>g.length>1),refunds:s.items.filter(i=>i.est).map(i=>({id:i.id,status:i.est})),errors:s.info.filter(i=>i.erro),action:"Revisar suspeitas antes de alterar registros"};
    }
    case 5: return {subscriptions:s.economy.ass,smallPurchases:s.economy.peq,increases:s.economy.subiu,avoidable:s.economy.evit.map(i=>({description:i.desc,cents:cents(i.val)}))};
    case 6: return {base:cents(s.budget.base),groups:Object.fromEntries(Object.entries(s.budget.v).map(([k,v])=>[k,cents(v)])),percentages:s.budget.P,limits:v.state.orc||{}};
    case 7: return {projection:Array.from({length:12},(_,n)=>({month:m+n+1,committed:s.items.filter(i=>!i.ign&&i.tipo!=="Entrada"&&i.m<=m+n+1&&i.mEnd>=m+n+1).reduce((a,i)=>a+cents(i.val),0)})),coverage:"Compromissos conhecidos, sem saldo bancário em tempo real"};
    case 8: return {total:cents(s.investments),contributions:cents(s.contributions),holdings:s.holdings,limitation:"Rentabilidade real e impostos exigem dados adicionais verificados."};
    case 9: return {goals:Object.entries(v.state.alvos||{}).map(([name,g])=>{const saved=s.holdings.filter(i=>i.goal===name).reduce((a,i)=>a+cents(i.val),0);return {name,target:cents(g.alvo),saved,remaining:Math.max(0,cents(g.alvo)-saved),deadline:g.prazo||null};})};
    case 10: return {status:"indisponível",reason:"Consulta pública de preços ainda não integrada."};
    case 11: return {...summary,categories:Object.entries(list.filter(i=>i.tipo!=="Entrada").reduce((a,i)=>{a[i.cat]=(a[i.cat]||0)+cents(i.val);return a;},{})).map(([name,cents])=>({name,cents}))};
    case 12: return {alerts:[...new Map([...s.info.filter(i=>i.erro).map(i=>({id:"file:"+i.nome,message:"Falha de importação",source:i.nome})),...Object.entries(v.state.cartoes).filter(([,c])=>c.venc).map(([key,c])=>({id:"due:"+key,message:"Vencimento de cartão no dia "+c.venc,source:key}))].map(a=>[a.id,a])).values()]};
    default: throw Error("Agente inválido.");
  }
}
function createEngine(store) {
  let running=false;
  store.update(v=>{for(const j of v.jobs) if(["fila","executando"].includes(j.status)){j.status="erro";j.error="Execução interrompida. Execute novamente.";}});
  async function drain() {
    if(running) return;
    running=true;
    try {
      let job;
      while((job=store.read().jobs.find(j=>j.status==="fila"))) {
        store.update(v=>{v.jobs.find(j=>j.id===job.id).status="executando";});
        try {
          const output=job.agent===2?await require("./drive.cjs").sync(store,new AbortController().signal):analyze(store.read(),job.agent,job.month);
          store.update(v=>{Object.assign(v.jobs.find(j=>j.id===job.id),{status:"concluído",output,finished:new Date().toISOString()});v.agents.find(a=>a.id===job.agent).last=new Date().toISOString();if(job.agent===12)v.alerts=output.alerts;});
        } catch(error) {store.update(v=>Object.assign(v.jobs.find(j=>j.id===job.id),{status:"erro",error:error.message}));}
      }
    } finally {running=false;}
  }
  return {enqueue(agent,month) {
    if(!Number.isInteger(agent)||agent<1||agent>12) throw Error("Agente inválido.");
    const id=store.update(v=>{
      if(v.agents[agent-1].paused) throw Error("Agente pausado.");
      const previous=v.jobs.find(j=>j.agent===agent&&["fila","executando"].includes(j.status));
      if(previous)return previous.id;
      const job={id:randomUUID(),agent,month,status:"fila",created:new Date().toISOString()};
      v.jobs=v.jobs.slice(-99);v.jobs.push(job);return job.id;
    });
    setImmediate(drain);return id;
  }};
}
module.exports={initial,analyze,createEngine};
