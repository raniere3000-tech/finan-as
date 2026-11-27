function productName(value){
  if(typeof value!=="string"||value.trim().length<3||value.length>120)throw Error("Informe somente o nome de um produto, entre 3 e 120 caracteres.");
  if(/[\r\n@]|(?:\d[.\s/-]?){11,}/.test(value))throw Error("Use somente o nome público do produto.");
  return value.trim();
}
async function research(product,signal,request=fetch){
  const query=productName(product);
  const url=new URL("https://api.mercadolibre.com/sites/MLB/search");
  url.searchParams.set("q",query);url.searchParams.set("limit","10");
  const response=await request(url,{redirect:"error",signal:signal?AbortSignal.any([signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000)});
  if(!response.ok){await response.body?.cancel();throw Error("A pesquisa pública está indisponível (HTTP "+response.status+"). Nenhum preço foi confirmado.");}
  const raw=await require("./network.cjs").readText(response,300000);
  const data=JSON.parse(raw),date=new Date().toISOString();
  const offers=(data.results||[]).filter(r=>r.currency_id==="BRL"&&Number.isFinite(r.price)&&r.price>0).map(r=>{
    let link,image;
    try{const parsed=new URL(r.permalink);if(parsed.protocol==="https:"&&/(^|\.)mercadolivre\.com\.br$/.test(parsed.hostname))link=parsed.href;}catch{}
    try{const parsed=new URL(r.thumbnail);if(parsed.protocol==="https:"&&/(^|\.)mlstatic\.com$/.test(parsed.hostname))image=parsed.href;}catch{}
    return {image,title:String(r.title||"").slice(0,200),cents:Math.round(r.price*100),source:String(r.seller?.nickname||"Mercado Livre").slice(0,100),url:link,date,specifications:(r.attributes||[]).slice(0,30).map(a=>({name:String(a.name||"").slice(0,100),value:String(a.value_name||"").slice(0,200)})),shipping:"Frete e condições devem ser confirmados na loja."};
  }).sort((a,b)=>a.cents-b.cents);
  return {product:query,date,offers,coverage:"Resultados públicos disponíveis no fornecedor consultado."};
}
function compare(input){
  if(!Array.isArray(input)||input.length>20)throw Error("Compare até 20 ofertas.");
  return input.map(o=>{
    for(const k of ["cents","shipping","fees","tariffCents","months"])if(o[k]!==undefined&&(!Number.isSafeInteger(o[k])||o[k]<0))throw Error("Custos devem usar inteiros positivos.");
    if(o.monthlyKwh!==undefined&&(!Number.isFinite(o.monthlyKwh)||o.monthlyKwh<0||o.monthlyKwh>1e7))throw Error("Consumo energético inválido.");
    if(!Number.isSafeInteger(o.cents))throw Error("Informe o preço em centavos.");
    return {...o,total:o.cents+(o.shipping||0)+(o.fees||0)+Math.round((o.monthlyKwh||0)*(o.tariffCents||0)*(o.months||0))};
  }).sort((a,b)=>a.total-b.total);
}
module.exports={research,compare,productName};
