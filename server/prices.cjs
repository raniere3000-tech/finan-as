function productName(value){
  if(typeof value!=="string"||value.trim().length<3||value.length>120)throw Error("Informe somente o nome de um produto, entre 3 e 120 caracteres.");
  if(/[\r\n@]|\b\d{11,}\b/.test(value))throw Error("Use somente o nome público do produto.");
  return value.trim();
}
async function research(product,signal,request=fetch){
  const query=productName(product);
  const url=new URL("https://api.mercadolibre.com/sites/MLB/search");
  url.searchParams.set("q",query);url.searchParams.set("limit","10");
  const response=await request(url,{redirect:"error",signal:signal?AbortSignal.any([signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000)});
  if(!response.ok){await response.body?.cancel();throw Error("A pesquisa pública está indisponível (HTTP "+response.status+"). Nenhum preço foi confirmado.");}
  const raw=await response.text();
  if(raw.length>300000)throw Error("Resposta de preços acima do limite.");
  const data=JSON.parse(raw),date=new Date().toISOString();
  const offers=(data.results||[]).filter(r=>r.currency_id==="BRL"&&Number.isFinite(r.price)&&r.price>0).map(r=>{
    let link;
    try{const parsed=new URL(r.permalink);if(parsed.protocol==="https:"&&/(^|\.)mercadolivre\.com\.br$/.test(parsed.hostname))link=parsed.href;}catch{}
    return {title:String(r.title||"").slice(0,200),cents:Math.round(r.price*100),source:"Mercado Livre",url:link,date,shipping:"Frete e condições devem ser confirmados na loja."};
  }).sort((a,b)=>a.cents-b.cents);
  return {product:query,date,offers,coverage:"Resultados públicos disponíveis no fornecedor consultado."};
}
function compare(input){
  if(!Array.isArray(input)||input.length>20)throw Error("Compare até 20 ofertas.");
  return input.map(o=>{
    for(const k of ["cents","shipping","fees","monthlyKwh","tariffCents","months"])if(o[k]!==undefined&&(!Number.isSafeInteger(o[k])||o[k]<0))throw Error("Custos devem usar inteiros positivos.");
    if(!Number.isSafeInteger(o.cents))throw Error("Informe o preço em centavos.");
    return {...o,total:o.cents+(o.shipping||0)+(o.fees||0)+(o.monthlyKwh||0)*(o.tariffCents||0)*(o.months||0)};
  }).sort((a,b)=>a.total-b.total);
}
module.exports={research,compare,productName};
