(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.FinanWorldRoutine=api;})(globalThis,function(){
 'use strict';
 const actions={idle:{atlas:'movimento',frames:[0,0,1,2,3],fps:2,loop:true},walk:{atlas:'movimento',frames:[4,5,6,7],fps:6,loop:true},sit:{atlas:'movimento',frames:[8,9,10,11],fps:5},seated:{atlas:'movimento',frames:[11],fps:1,loop:true},stand:{atlas:'movimento',frames:[11,10,9,8],fps:5},wave:{atlas:'movimento',frames:[12,13,14,15,14,13,12],fps:5},water:{atlas:'atividades',frames:[0,1,2,2,1,3],fps:3,loop:true},read:{atlas:'atividades',frames:[4,4,5,6,5,7],fps:2,loop:true},sleep:{atlas:'atividades',frames:[8,8,9,10,11],fps:2,loop:true},celebrate:{atlas:'atividades',frames:[12,13,14,13,12],fps:5}};
 const same=(a,b)=>Math.round(a.x)===Math.round(b.x)&&Math.round(a.y)===Math.round(b.y);
 function path(from,to,blocked=[]){const start={x:Math.round(from.x),y:Math.round(from.y)},goal={x:Math.round(to.x),y:Math.round(to.y)},key=p=>p.x+','+p.y,solid=new Set(blocked.map(key));if(goal.x<0||goal.x>9||goal.y<0||goal.y>5||solid.has(key(goal)))return null;
  const q=[start],seen=new Map([[key(start),null]]);for(let i=0;i<q.length;i++){const c=q[i];if(same(c,goal)){const rows=[];let p=c;while(p){rows.push(p);p=seen.get(key(p));}return rows.reverse().slice(1);}for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:c.x+d[0],y:c.y+d[1]},k=key(n);if(n.x<0||n.x>9||n.y<0||n.y>5||solid.has(k)||seen.has(k))continue;seen.set(k,c);q.push(n);}}return null;
 }
 class Engine{
  constructor({random=Math.random,onChange=()=>{},now=Date.now()}={}){this.random=random;this.onChange=onChange;this.wallNow=now;this.time=0;this.room='outside';this.auto=true;this.reduced=false;this.paused=false;this.disposed=false;this.blocked=[];this.selected='both';this.characters={capi:{id:'capi',x:3,y:3,room:'outside',action:'idle',since:0,until:4500,path:[],recent:[]},capibella:{id:'capibella',x:6,y:3,room:'outside',action:'read',since:0,until:11000,path:[],recent:[]}};}
  set(a,action,duration=8000){a.action=action;a.since=this.time;a.until=this.time+duration;a.path=[];a.recent.push(action);a.recent=a.recent.slice(-3);this.onChange(a);}
  visible(){return Object.values(this.characters).filter(a=>(this.selected==='both'||this.selected===a.id)&&a.room===this.room);}
  go(a,target,next='idle'){const other=Object.values(this.characters).filter(b=>b!==a&&b.room===a.room).map(b=>b.path.length?b.path[b.path.length-1]:({x:Math.round(b.x),y:Math.round(b.y)})),route=path(a,target,[...this.blocked,...other]);if(!route)return false;if(this.reduced){a.x=target.x;a.y=target.y;this.set(a,next);return true;}a.next=next;a.path=route;if(!route.length){this.set(a,next);return true;}a.action=['read','sleep','seated','sit'].includes(a.action)?'stand':'walk';a.since=this.time;a.until=this.time+850;this.onChange(a);return true;}
  command(id,kind,target){const a=this.characters[id];if(!a||this.disposed||!this.visible().includes(a))return false;
   if(kind==='call')return this.go(a,target,'wave');
   if(kind==='water')return this.go(a,{x:5,y:4},'water');
   if(kind==='read')return this.go(a,{x:id==='capi'?3:6,y:3},'read');
   if(kind==='rest')return this.go(a,{x:id==='capi'?2:7,y:3},'sit');
   if(kind==='walk')return this.go(a,{x:1+Math.floor(this.random()*8),y:Math.floor(this.random()*6)},'idle');
   if(kind==='together'){if(this.visible().length!==2)return false;const one=this.go(this.characters.capi,{x:4,y:2},'wave'),two=this.go(this.characters.capibella,{x:6,y:2},'wave');return one&&two;}
   if(['wave','idle','celebrate'].includes(kind)){this.set(a,kind,5000);return true;}return false;
  }
  tick(ms){if(this.paused||this.disposed)return;const dt=Math.max(0,Math.min(100,ms));this.time+=dt;
   for(const a of this.visible()){if(this.reduced)continue;
    if(a.action==='stand'&&this.time>=a.until){a.action=a.path.length?'walk':'idle';a.since=this.time;}
    if(a.action==='walk'&&a.path.length){const p=a.path[0];if(this.blocked.some(b=>same(b,p))){this.set(a,'idle',2000);continue;}const dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy),step=dt/1100;if(Math.abs(dx)>.01)a.left=dx<0;if(d<=step){a.x=p.x;a.y=p.y;a.path.shift();}else{a.x+=dx/d*step;a.y+=dy/d*step;}if(!a.path.length)this.set(a,a.next||'idle',10000);}
    else if(this.time>=a.until){if(a.action==='sit'){this.set(a,'seated',16000);continue;}if(!this.auto){this.set(a,'idle');continue;}const night=(new Date(this.wallNow+this.time).getHours()<6||new Date(this.wallNow+this.time).getHours()>=22),pool=night?['rest','read','walk']:['water','read','rest','walk'],opts=pool.filter(k=>!a.recent.includes({water:'water',read:'read',rest:'seated',walk:'walk'}[k]));if(!this.command(a.id,(opts.length?opts:pool)[Math.floor(this.random()*(opts.length||pool.length))]))this.set(a,'idle',4000);}
   }
  }
  frame(a){const s=actions[a.action]||actions.idle,i=this.reduced?0:Math.floor(Math.max(0,this.time-a.since)*s.fps/1000);return {atlas:s.atlas,index:s.frames[s.loop?i%s.frames.length:Math.min(i,s.frames.length-1)]};}
  dispose(){this.disposed=true;this.paused=true;for(const a of Object.values(this.characters))a.path=[];}
 }
 return {actions,path,Engine};
});