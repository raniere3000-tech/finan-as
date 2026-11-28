const core = require("./core.cjs");
const dateToday = () => new Intl.DateTimeFormat("en-CA", {timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
function validDate(value) {
  if (typeof value !== "string" || !/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T12:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}
function dueDate(day, today) {
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;
  let year = Number(today.slice(0,4)), month = Number(today.slice(5,7)) - 1;
  function date() {
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year,month,Math.min(day,last))).toISOString().slice(0,10);
  }
  if (date() < today) month++;
  return date();
}
function reminderDate(reminder,today){
  if(!reminder.monthly)return reminder.date;
  const day=Number(reminder.date.slice(-2)),current=today.slice(0,7)+"-01";
  const thisDue=dueDate(day,current);
  const pending=thisDue>=reminder.date&&thisDue<today&&(!reminder.completedThrough||thisDue>reminder.completedThrough);
  const next=pending?thisDue:dueDate(day,today);
  return next<reminder.date?reminder.date:next;
}
function alerts(v, today = dateToday()) {
  if (!validDate(today)) throw Error("Data inválida.");
  const now = new Date(today + "T12:00:00Z");
  const m = now.getUTCFullYear()*12 + now.getUTCMonth();
  const snapshot = core.snapshot(v.state,m);
  const out = [];
  const add = (id,message,source,date,priority="normal") => out.push({id,message,source,date,priority});
  for (const f of snapshot.info.filter(f=>f.erro)) add("file:"+f.nome,"Falha de importação",f.nome,today,"alta");
  for (const [key,c] of Object.entries(v.state.cartoes)) {
    if (c.terceiro) continue;
    for (const [field,label] of [["venc","Vencimento"],["fech","Fechamento"]]) {
      const date = dueDate(Number(c[field]),today);
      if (date) {
        const distance = (new Date(date + "T12:00:00Z") - now)/86400000;
        if (distance <= 7) add(field+":"+key+":"+date,label+" de "+(c.alias||key),key,date,distance<=1?"alta":"normal");
      }
    }
  }
  for (const reminder of v.reminders || []) {
    const date=reminderDate(reminder,today);
    if (date && (!reminder.completedThrough||date>reminder.completedThrough) && date <= new Date(now.getTime()+7*86400000).toISOString().slice(0,10)) {
      add("reminder:"+reminder.id+":"+date,reminder.title,"Lembrete pessoal",date,date<=today?"alta":"normal");
    }
  }
  for(const recurring of snapshot.economy.ass){
    const rows=snapshot.items.filter(i=>!i.ign&&i.N<=1&&core.merchant(i.desc)===recurring.k&&i.m<m);
    const recent=rows.sort((a,b)=>b.date-a.date)[0];
    if(!recent||Date.parse(today+"T12:00:00Z")-recent.date.getTime()>65*86400000)continue;
    const date=dueDate(recent.date.getUTCDate(),today);
    if(date&&Date.parse(date+"T12:00:00Z")-now<=7*86400000){
      const key=require("node:crypto").createHash("sha256").update(recurring.k).digest("hex");
      add("recurring:"+key+":"+date,"Conferir possível conta recorrente: "+recurring.k,"Recorrência observada; confirme a obrigação",date);
    }
  }
  for(const investment of v.state.invest||[]){
    const date=investment.maturity;
    if(validDate(date)&&date<=new Date(now.getTime()+7*86400000).toISOString().slice(0,10)){
      add("investment:"+investment.id+":"+date,"Vencimento de "+investment.nome,"Investimentos",date,date<=today?"alta":"normal");
    }
  }
  const goals=require("./insights.cjs").goals(v,snapshot,m).goals;
  for(const goal of goals){
    if(goal.overdue)add("goal:late:"+goal.name+":"+m,"Meta com prazo ultrapassado: "+goal.name,"Metas",today,"alta");
    else if(goal.target>0&&goal.saved>=goal.target*0.9&&goal.remaining>0)add("goal:near:"+goal.name+":"+m,"Meta próxima do objetivo: "+goal.name,"Metas",today);
  }
  const expenses = snapshot.limits;
  for (const [key,limit] of Object.entries(v.state.orc||{})) {
    if (Number.isFinite(limit) && limit>0 && (expenses[key]||0)>limit) {
      add("limit:"+key+":"+m,"Limite de orçamento ultrapassado",key,today,"alta");
    }
  }
  if (!v.lastImport || now.getTime()-Date.parse(v.lastImport)>30*86400000) {
    add("freshness:"+today,"Atualize os extratos para melhorar a cobertura dos cálculos","Importações",today);
  }
  if(v.state.sharing?.expenses.length){const shared=require("./sharing.cjs").view(v);for(const q of shared.charges.filter(q=>q.remaining>0&&q.due<=new Date(now.getTime()+7*86400000).toISOString().slice(0,10)))add("sharing:"+q.id,(q.isLate?"Participação atrasada: ":"Participação a conferir: ")+(shared.participants.find(p=>p.id===q.personId)?.name||"Participante"),"Compartilhamentos",q.due,q.isLate?"alta":"normal");}
  const frequency=require('./journey.cjs').answer(v,12,'comunicacao03'),days=({Semanal:7,Quinzenal:15,Mensal:30})[frequency];if(days){const journey=v.state.journey,last=Math.max(0,...Object.values(journey.answers).map(a=>Date.parse(a.at)),...(journey.checkIns||[]).map(r=>Date.parse(r.at)));if(now.getTime()-last>=days*86400000)add('journey:check-in','Seu check-in financeiro está disponível','Minha jornada',today);}
  if(frequency!=='Somente quando eu pedir'){const q=require('./context-questions.cjs').list(v,{audit:false})[0];if(q)add('question:'+q.id+':'+m,q.text,'Aprendizagem · revisar na minha jornada',today);}
  return [...new Map(out.map(item=>[item.id,item])).values()].sort((a,b)=>a.date.localeCompare(b.date));
}
function saveReminder(v,input) {
  if (typeof input.title!=="string" || !input.title.trim() || input.title.length>150 || !validDate(input.date)) throw Error("Informe título e data válidos.");
  v.reminders ||= [];
  const old = v.reminders.find(r=>r.id===input.id);
  const value = {id:old?.id||require("node:crypto").randomUUID(),title:input.title.trim(),date:input.date,monthly:!!input.monthly};
  if (old) Object.assign(old,value);
  else {
    if (v.reminders.length>=200) throw Error("Limite de lembretes atingido.");
    v.reminders.push(value);
  }
  return value;
}
function deliver(v,timestamp=new Date()){
  const prefs=require("./knowledge.cjs").value(v,12,"notification:preferences",v.notificationPrefs||{enabled:false,hour:9,maxDaily:10});
  if(!prefs.enabled)return [];
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"}).formatToParts(timestamp);
  const get=type=>parts.find(p=>p.type===type)?.value;
  const day=get("year")+"-"+get("month")+"-"+get("day");
  if(Number(get("hour"))<prefs.hour)return [];
  v.notifications||=[];
  const count=v.notifications.filter(n=>n.day===day).length;
  const candidates=(v.alerts||[]).filter(a=>!v.notifications.some(n=>n.alertId===a.id)).slice(0,Math.max(0,prefs.maxDaily-count));
  const rows=candidates.map(a=>({id:require("node:crypto").randomUUID(),alertId:a.id,day,message:a.message,source:a.source,sent:false}));
  v.notifications.push(...rows);v.notifications=v.notifications.slice(-1000);return rows;
}
module.exports = {reminderDate,deliver,dateToday,validDate,dueDate,alerts,saveReminder};
