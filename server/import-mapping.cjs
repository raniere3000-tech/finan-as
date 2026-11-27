const core=require("./core.cjs");
function validate(input){
 if(typeof input.prefix!=="string"||input.prefix.length<1||input.prefix.length>100)throw Error("Informe um prefixo de arquivo.");
 const columns={};
 for(const field of ["date","description","amount","bank","card","installment"]){
   const value=input.columns?.[field];
   if(value===undefined&&["bank","card","installment"].includes(field))continue;
   if(!Number.isInteger(value)||value<0||value>99)throw Error("Colunas usam índices de 0 a 99.");
   columns[field]=value;
 }
 return {prefix:input.prefix,columns,skipHeader:!!input.skipHeader,invert:!!input.invert};
}
function apply(file,mapping){
 if(!mapping)return file;
 const rows=file.rows||core.linesToRows(file.text||"");
 const selected=mapping.skipHeader?rows.slice(1):rows;
 const transformed=selected.filter(r=>r.some(c=>String(c).trim())).map(row=>{
   const c=mapping.columns;

   return [row[c.date],row[c.description],(mapping.invert?-1:1)*core.parseValue(row[c.amount],typeof row[c.amount]==="number"),row[c.bank]||"Banco novo",row[c.card]||"",row[c.installment]||""];
 });
 return {...file,colMode:true,rows:[["Data","Descrição","Valor","Banco","Final do cartão","Parcela"],...transformed],text:undefined};
}
function preserve(v,previous,candidate){
 const snapshot=f=>core.snapshot({...v.state,arquivos:[f],manuais:[],edicoes:{}},core.monthIndex(new Date())).rawItems;
 const before=snapshot(previous),after=snapshot(candidate);
 const identity=i=>[core.isoD(i.date),core.merchant(i.desc),i.cardKey,i.n,i.N].join("|");
 const groups=new Map();
 for(const item of after){const key=identity(item);groups.set(key,[...(groups.get(key)||[]),item]);}
 const oldCounts=new Map();for(const item of before){const key=identity(item);oldCounts.set(key,(oldCounts.get(key)||0)+1);}
 const unresolved=[];
 for(const item of before){
   const correction=v.state.edicoes[item.id];if(!correction)continue;
   const matches=groups.get(identity(item))||[];
   const oldCount=oldCounts.get(identity(item));
   if(matches.length===1&&oldCount===1){v.state.edicoes[matches[0].id]={...correction,...v.state.edicoes[matches[0].id]};}
   else unresolved.push(item.id);
 }
 return unresolved;
}
module.exports={validate,apply,preserve};
