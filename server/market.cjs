const {randomUUID}=require("node:crypto");
const prices=require("./prices.cjs");
function record(v,result){
 v.priceHistory||=[];
 const promotions=[];
 for(const offer of result.offers){
   const identity=offer.url||offer.title+"|"+offer.source;
   const previous=v.priceHistory.filter(p=>p.identity===identity&&p.product===result.product&&Date.parse(result.date)-Date.parse(p.date)<=30*86400000);
   const lowest=previous.length?Math.min(...previous.map(p=>p.cents)):null;
   if(lowest!==null&&offer.cents<lowest)promotions.push({...offer,previousLowest:lowest,saving:lowest-offer.cents});
   v.priceHistory.push({...offer,identity,product:result.product});
 }
 v.priceHistory=v.priceHistory.slice(-10000);
 require("./learning.cjs").record(v,{id:"price:"+require("node:crypto").createHash("sha256").update(JSON.stringify([result.product,result.date,result.offers.map(o=>o.cents)])).digest("hex"),source:"outcomes",agent:10,key:"price:"+result.product.slice(0,100),value:{observedAt:result.date,lowest:result.offers.length?Math.min(...result.offers.map(o=>o.cents)):null,offers:result.offers.length},type:"semântica"});
 const month=require("./core.cjs").monthIndex(new Date());
 const summary=require("./engine.cjs").analyze(v,1,month);
 const margin=Math.max(0,summary.income-summary.expenses);
 return {...result,promotions,affordability:{historicalMonthlyMargin:margin,withinKnownMargin:result.offers.map(o=>({title:o.title,within:o.cents<=margin})),coverage:"Comparação local com lançamentos conhecidos. Não equivale a saldo bancário."}};
}
function watch(v,input){
 const product=prices.productName(input.product);
 if(!Number.isSafeInteger(input.maxCents)||input.maxCents<0||!Number.isInteger(input.minutes)||input.minutes<15||input.minutes>10080)throw Error("Informe preço-alvo em centavos e intervalo de 15 a 10080 minutos.");
 v.priceWatches||=[];
 const old=v.priceWatches.find(w=>w.id===input.id);
 const row={id:old?.id||randomUUID(),product,maxCents:input.maxCents,minutes:input.minutes,paused:!!input.paused,lastAttempt:old?.lastAttempt||0};
 if(old)Object.assign(old,row);else {if(v.priceWatches.length>=30)throw Error("Limite de 30 produtos monitorados.");v.priceWatches.push(row);}
 require("./learning.cjs").record(v,{source:"commands",agent:10,key:"price:watch:"+row.id,value:{product,maxCents:row.maxCents,minutes:row.minutes},explicit:true,type:"preferências"});
 return row;
}
function manualOffer(v,input){
 const product=prices.productName(input.product);
 let url;try{url=new URL(input.url);}catch{throw Error("Informe a URL pública da oferta.");}
 if(url.protocol!=="https:"||url.username||url.password)throw Error("Use URL HTTPS sem credenciais.");
 if(!Number.isSafeInteger(input.cents)||input.cents<=0||typeof input.source!=="string"||input.source.length>100)throw Error("Informe loja e preço válidos.");
 return record(v,{product,date:new Date().toISOString(),offers:[{title:product,source:input.source,url:url.href,cents:input.cents,date:new Date().toISOString(),verification:"informado pelo usuário"}]});
}
module.exports={record,watch,manualOffer};
