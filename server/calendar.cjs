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
    let date = reminder.date;
    if (reminder.monthly) date = dueDate(Number(reminder.date.slice(-2)),today);
    if (date && date <= new Date(now.getTime()+7*86400000).toISOString().slice(0,10)) {
      add("reminder:"+reminder.id+":"+date,reminder.title,"Lembrete pessoal",date,date<=today?"alta":"normal");
    }
  }
  for(const investment of v.state.invest||[]){
    const date=investment.maturity;
    if(validDate(date)&&date<=new Date(now.getTime()+7*86400000).toISOString().slice(0,10)){
      add("investment:"+investment.id+":"+date,"Vencimento de "+investment.nome,"Investimentos",date,date<=today?"alta":"normal");
    }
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
module.exports = {dateToday,validDate,dueDate,alerts,saveReminder};
