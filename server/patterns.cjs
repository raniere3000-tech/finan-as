const crypto=require("node:crypto");
function recurring(items,through){
 const groups=new Map();
 for(const item of items.filter(i=>!i.ign&&i.tipo!=="Entrada"&&i.N<=1&&i.m<=through&&i.m>=through-35)){
  const merchant=require("./core.cjs").merchant(item.desc),row=groups.get(merchant)||{merchant,category:item.cat,amounts:{}};
  row.amounts[item.m]=(row.amounts[item.m]||0)+Math.round(item.val*100);groups.set(merchant,row);
 }
 return [...groups.values()].flatMap(row=>{
  const months=Object.keys(row.amounts).map(Number).sort((a,b)=>a-b),amounts=Object.values(row.amounts);
  if(months.length<3&&!(months.length===2&&months[1]-months[0]===12))return [];
  const average=Math.round(amounts.reduce((a,b)=>a+b,0)/amounts.length);
  const variation=average>0?Math.sqrt(amounts.reduce((s,n)=>s+(n-average)**2,0)/amounts.length)/average:null;
  const seasons={};
  for(let slot=0;slot<12;slot++){const entries=months.filter(m=>m%12===slot).map(m=>row.amounts[m]);if(entries.length>=2)seasons[slot]={cents:Math.round(entries.reduce((a,b)=>a+b,0)/entries.length),samples:entries.length};}
  return [{...row,months:months.length,lastMonth:months.at(-1),averageCents:average,variation,seasonal:seasons,frequency:months.every((m,i)=>!i||m-months[i-1]===12)?"annual":months.at(-1)-months[0]<=months.length+1?"monthly":"irregular",key:"recurrence:"+(row.merchant.length<=110?row.merchant:crypto.createHash("sha256").update(row.merchant).digest("hex"))}];
 });
}
module.exports={recurring};
