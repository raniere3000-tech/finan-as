(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.FinanWorldProgress=api;})(globalThis,function(){
 'use strict';
 const rules={restraint:{xp:2,limit:1},checkin:{xp:5,limit:1},record:{xp:2,limit:5},review:{xp:10,limit:1},lesson:{xp:15,limit:1},weekly:{xp:25,limit:1}};
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),clone=o=>JSON.parse(JSON.stringify(o));
 function zone(value){if(typeof value!=='string'||value.length>80)throw Error('Fuso horário inválido.');try{new Intl.DateTimeFormat('en',{timeZone:value}).format();}catch{throw Error('Fuso horário inválido.');}return value;}
 function day(now=Date.now(),tz='UTC'){zone(tz);const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now)).map(v=>[v.type,v.value]));return p.year+'-'+p.month+'-'+p.day;}
 function week(d){const t=new Date(d+'T12:00:00Z'),n=(t.getUTCDay()+6)%7;t.setUTCDate(t.getUTCDate()-n);return t.toISOString().slice(0,10);}
 function level(xp){let n=1;while(50*n*(n+1)<=xp)n++;return n;}
 function init(state,now=Date.now()){state.journey??={};state.journey.world??={};const w=state.journey.world;if(!w.progress)w.progress={schema:1,xp:0,zone:'UTC',events:[],seen:{},records:{},classified:{},reviewed:[],weekly:{},baseline:false,createdAt:new Date(now).toISOString()};return w.progress;}
 function enabled(state){return state.journey?.world?.enabled===true;}
 function validate(state){const p=state.journey?.world?.progress;if(!p)return true;if(p.schema!==1||!Number.isSafeInteger(p.xp)||p.xp<0||p.xp>100000000||!Array.isArray(p.events)||p.events.length>20000||!p.seen||!p.records||!p.classified||!Array.isArray(p.reviewed)||p.reviewed.length>2||!p.weekly||typeof p.baseline!=='boolean')throw Error('Progresso do mundo inválido.');zone(p.zone);for(const field of ['seen','records','classified','weekly'])if(typeof p[field]!=='object'||Array.isArray(p[field])||Object.keys(p[field]).length>100000||Object.keys(p[field]).some(k=>['__proto__','constructor','prototype'].includes(k)))throw Error('Registro de progresso inválido.');if(p.events.some(e=>!rules[e.kind]||e.xp!==rules[e.kind].xp||typeof e.key!=='string'||e.key.length>240||!Number.isFinite(Date.parse(e.at))))throw Error('Evento de progresso inválido.');return true;}
 function count(p,kind,period){return p.events.filter(e=>e.kind===kind&&e.period===period).length;}
 function grant(state,kind,identity,now=Date.now()){
  if(!enabled(state))return false;const p=init(state,now),r=rules[kind];if(!r||typeof identity!=='string'||identity.length>180||!identity)throw Error('Evento de experiência inválido.');
  const d=day(now,p.zone),period=kind==='weekly'?week(d):d,key=kind+':'+identity;if(own(p.seen,key))return false;
  if(Object.keys(p.seen).length>=100000||p.events.length>=20000)throw Error('O histórico de experiência atingiu o limite. Exporte um backup antes de continuar.');
  p.seen[key]=true;
  if(count(p,kind,period)>=r.limit)return false;
  p.events.push({key,kind,xp:r.xp,period,at:new Date(now).toISOString()});p.xp+=r.xp;return true;
 }
 function observe(state,items,now=Date.now()){
  if(!enabled(state))return;const p=init(state,now),rows=items.filter(i=>i.out&&typeof i.id==='string'&&typeof i.fingerprint==='string');const first=!p.baseline;
  for(const row of rows){
   const id='id:'+row.id,fp='fp:'+row.fingerprint,known=own(p.records,id)||own(p.records,fp),wasClassified=own(p.classified,id)||own(p.classified,fp);
   if(!own(p.records,id)||!own(p.records,fp)){if(Object.keys(p.records).length+2>100000)throw Error('Limite de lançamentos acompanhados atingido.');p.records[id]=true;p.records[fp]=true;}
   if(row.classified){
    p.classified[id]=true;p.classified[fp]=true;if(!wasClassified){if(!first&&known){p.reviewed.push(fp);p.reviewed=p.reviewed.slice(-3);}}
    if(!first&&!wasClassified)grant(state,'record',row.fingerprint,now);
   }
  }
  p.baseline=true;
  if(!first&&p.reviewed.length){const remaining=rows.filter(r=>!r.classified).length;if(p.reviewed.length>=3||remaining===0){grant(state,'review',day(now,p.zone),now);p.reviewed=[];}else p.reviewed=p.reviewed.slice(-2);}
 }
 function command(state,b,now=Date.now()){
  if(!enabled(state))throw Error('Ative o Mundo dos Capis para registrar experiência.');const p=init(state,now),d=day(now,p.zone);
  if(b.action==='check-in'){if(b.timeZone&&b.timeZone!==p.zone){zone(b.timeZone);if(!p.events.length)p.zone=b.timeZone;}return {awarded:grant(state,'checkin',day(now,p.zone),now)};}
  if(b.action==='resist-spending'){if(b.confirm!==true)throw Error('Confirme que adiou uma compra por impulso.');return {awarded:grant(state,'restraint',d,now)};}
  if(b.action==='weekly-step'){if(!['records','pending','plan'].includes(b.step)||b.confirm!==true)throw Error('Confirme a etapa da revisão semanal.');const k=week(d),steps=p.weekly[k]??=[];if(!steps.includes(b.step))steps.push(b.step);if(steps.length===3)return {awarded:grant(state,'weekly',k,now)};return {awarded:false};}
  throw Error('Ação de experiência desconhecida.');
 }
 function view(state,now=Date.now()){const p=init(state,now),n=level(p.xp),d=day(now,p.zone),base=50*n*(n-1),next=50*n*(n+1);return {schema:1,xp:p.xp,level:n,levelBase:base,nextLevelXP:next,percent:Math.round((p.xp-base)/(next-base)*100),zone:p.zone,checkin:count(p,'checkin',d)>0,today:{restraint:count(p,'restraint',d)>0,records:count(p,'record',d),review:count(p,'review',d)>0,lessons:count(p,'lesson',d)},weeklySteps:clone(p.weekly[week(d)]||[]),weeklyDone:count(p,'weekly',week(d))>0,history:clone(p.events.slice(-20).reverse()),rewards:[{level:1,id:'welcome',label:'Primeiras folhas'},{level:2,id:'level-flowers',label:'Flores do caminho'},{level:3,id:'level-shrub',label:'Arbusto acolhedor'},{level:4,id:'level-tree',label:'Árvore dos planos'},{level:5,id:'level-pond',label:'Lagoa do bosque'}].filter(r=>r.level<=n),mission:!count(p,'checkin',d)?{title:'Faça seu check-in de hoje',detail:'Uma visita consciente, no seu ritmo.',action:'check-in',xp:5}:!count(p,'record',d)?{title:'Registre ou confira uma movimentação',detail:'Quando houver um gasto real, registre ou confira a importação.',action:'records',xp:2}:!(state.journey?.world?.lessons||[]).some(l=>l.id==='reserve')?{title:'Descubra algo sobre sua reserva',detail:'Uma atividade rápida, sem precisar movimentar dinheiro.',action:'education',xp:15}:!count(p,'weekly',week(d))?{title:'Revise sua semana',detail:'Confira os registros, pendências e próximos passos.',action:'weekly',xp:25}:{title:'Acompanhe seus objetivos',detail:'Você pode observar o mundo e seguir no seu ritmo.',action:'goals',xp:0}};}
 function fingerprint(value){const text=JSON.stringify(value);let a=2166136261,b=2246822519;for(let i=0;i<text.length;i++){a=Math.imul(a^text.charCodeAt(i),16777619);b=Math.imul(b^text.charCodeAt(i),3266489917);}return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');}
 function rows(items){return items.filter(i=>!i.ign&&!i.estorno).map(i=>({id:String(i.id),fingerprint:fingerprint([i.date&&typeof i.date.toISOString==='function'?i.date.toISOString().slice(0,10):String(i.date).slice(0,10),String(i.desc||'').trim().toLocaleLowerCase('pt-BR'),Math.round(Number(i.val)*100),i.cardKey||i.meio||'',i.tipo]),out:i.tipo!=='Entrada',classified:i.edited===true||i.how==='manual'||(i.kind==='manual'&&i.origem!=='planilha'&&typeof i.cat==='string'&&i.cat.trim().length>0)}));}
 return {rules,zone,day,week,level,init,validate,grant,observe,command,view,fingerprint,rows};
});