const {randomUUID}=require("node:crypto");
function save(v,b){
 if(!["week","month","year"].includes(b.period)||!b.confirm)throw Error("Escolha uma periodicidade e confirme.");
 v.reportSchedules||=[];
 if(v.reportSchedules.length>=20)throw Error("Limite de 20 agendas.");
 const row={id:randomUUID(),period:b.period,category:String(b.category||"").slice(0,100),nextRun:new Date().toISOString(),paused:false};
 v.reportSchedules.push(row);return row;
}
function next(period,now=new Date()){
 const d=new Date(now);
 if(period==="week")d.setUTCDate(d.getUTCDate()+7);
 else if(period==="month"){d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+1);}
 else{d.setUTCMonth(0,1);d.setUTCFullYear(d.getUTCFullYear()+1);}
 return d.toISOString();
}
function archive(v,month,options={}){
 const period=options.period||"month";
 const today=require("./calendar.cjs").dateToday();
 const start=options.start||(period==="week"?new Date(Date.parse(today+"T12:00:00Z")-6*86400000).toISOString().slice(0,10):undefined);
 const html=require("./reports.cjs").report(v,month,"html",period,start,{category:options.category,end:options.end}).bytes.toString();
 if(Buffer.byteLength(html)>500000)throw Error("Relatório excedeu o limite de arquivamento.");
 const row={id:randomUUID(),created:new Date().toISOString(),month,period,html};
 v.reportArchive||=[];v.reportArchive.push(row);v.reportArchive=v.reportArchive.slice(-10);
 return {id:row.id,created:row.created,period,month};
}
module.exports={save,next,archive};
