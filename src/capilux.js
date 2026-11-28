/* Presentation only: no balance inference, identity identifiers or financial mutations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.Capilux=api;})(globalThis,function(){
 'use strict';
 const icons=['default','auto','couple','capi','capibella','family'];
 function validate(state){const p=state.capiluxAppearance;if(p!==undefined&&(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).some(k=>k!=='icon')||!icons.includes(p.icon)))throw Error('Preferência de ícone inválida.');return true;}
 function icon(state,{authenticated=false,privateMode=false,journey=state.journey}={}){if(!authenticated||!privateMode)return 'couple';const choice=state.capiluxAppearance?.icon||'default';if(!icons.includes(choice)||choice==='default')return 'couple';if(choice!=='auto')return choice;if(journey?.mode==='family')return 'family';if(journey?.mode==='couple')return 'couple';return journey?.characters?.selected==='capibella'?'capibella':journey?.characters?.selected==='capi'?'capi':'couple';}
 function periods(items,month,count,inMonth,isOut,toCents){return Array.from({length:count},(_,i)=>{const m=month-count+1+i,rows=items.filter(r=>inMonth(r,m));if(!rows.length)return {month:m,income:null,expense:null,net:null};const income=rows.filter(r=>!isOut(r)).reduce((s,r)=>s+toCents(r.val),0),expense=rows.filter(isOut).reduce((s,r)=>s+toCents(r.val),0);return {month:m,income,expense,net:income-expense};});}
 return {icons,validate,icon,periods};
});
