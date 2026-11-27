function validateAllocations(parts,total){
  if(!Array.isArray(parts)||parts.length<2||parts.length>20)throw Error("Divida a compra em 2 a 20 partes.");
  if(!Number.isSafeInteger(total)||total<=0)throw Error("A compra precisa ter valor positivo.");
  const normalized=parts.map(part=>{
    if(typeof part.cat!=="string"||!part.cat.trim()||!Number.isSafeInteger(part.cents)||part.cents<=0)throw Error("Confira categoria e valor de cada parte.");
    return {cat:part.cat.trim(),sub:String(part.sub||""),cents:part.cents};
  });
  if(normalized.reduce((sum,part)=>sum+part.cents,0)!==total)throw Error("A soma das partes precisa coincidir com o valor da compra.");
  return normalized;
}
function expandAllocations(items,edits){
  return items.flatMap(item=>{
    if(item.ign)return [item];
    const purchase=item.val<0&&item.est==="parcial"?item.estPar:item;
    const parts=(edits[purchase.id]||{}).allocations;
    if(!parts)return [item];
    let validated;
    try{validated=validateAllocations(parts,Math.round(purchase.val*100));}
    catch{return [{...item,allocationError:"Revise a divisão após a alteração do valor da compra."}];}
    const amount=Math.round(Math.abs(item.val)*100);
    let assigned=0;
    return validated.map((part,index)=>{
      const value=index===validated.length-1?amount-assigned:Math.floor(amount*part.cents/Math.round(purchase.val*100));
      assigned+=value;
      return {...item,id:item.id+"::split:"+index,allocationSource:item.id,cat:part.cat,sub:part.sub,val:(item.val<0?-value:value)/100,desc:item.desc+" · parte "+(index+1),how:"divisao"};
    });
  });
}
if(typeof module!=="undefined")module.exports={validateAllocations,expandAllocations};
