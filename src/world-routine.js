(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.FinanWorldRoutine=api;})(globalThis,function(){
 'use strict';
 const actions={
  reflect:{atlas:'movimento',frames:[0,1,2,3],fps:2,loop:true},idle:{atlas:'movimento',frames:[0,0,1,2,3],fps:2,loop:true},walk:{atlas:'movimento',frames:[4,5,6,7],fps:6,loop:true},
  sit:{atlas:'movimento',frames:[8,9,10,11],fps:5},seated:{atlas:'movimento',frames:[11],fps:1,loop:true},stand:{atlas:'movimento',frames:[11,10,9,8],fps:5},
  wave:{atlas:'movimento',frames:[12,13,14,15,14,13,12],fps:5},water:{atlas:'atividades',frames:[0,1,2,2,1,3],fps:3,loop:true},
  read:{atlas:'atividades',frames:[4,4,5,6,5,7],fps:2,loop:true},sleep:{atlas:'atividades',frames:[8,8,9,10,11],fps:2,loop:true},celebrate:{atlas:'atividades',frames:[12,13,14,13,12],fps:5}
 };
 function hourAt(now,zone){return zone?Number(new Intl.DateTimeFormat('en',{timeZone:zone,hour:'numeric',hourCycle:'h23'}).format(new Date(now))):new Date(now).getHours();}
 function sceneAt(hour){return hour<6||hour>=22?'night':hour>=18?'sunset':'meadow';}
 const same=(a,b)=>Math.round(a.x)===Math.round(b.x)&&Math.round(a.y)===Math.round(b.y);
 const key=p=>p.x+','+p.y;
 function path(from,to,blocked=[]){
  if(!to||![from.x,from.y,to.x,to.y].every(Number.isFinite))return null;
  const start={x:Math.round(from.x),y:Math.round(from.y)},goal={x:Math.round(to.x),y:Math.round(to.y)},solid=new Set(blocked.map(key));
  if(goal.x<0||goal.x>9||goal.y<0||goal.y>5||solid.has(key(goal)))return null;
  const q=[start],seen=new Map([[key(start),null]]);
  for(let i=0;i<q.length;i++){
   const c=q[i];if(same(c,goal)){const rows=[];let p=c;while(p){rows.push(p);p=seen.get(key(p));}return rows.reverse().slice(1);}
   for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:c.x+dx,y:c.y+dy},k=key(n);if(n.x<0||n.x>9||n.y<0||n.y>5||solid.has(k)||seen.has(k))continue;seen.set(k,c);q.push(n);}
  }
  return null;
 }
 class Engine{
  constructor({random=Math.random,onChange=()=>{},now=Date.now(),clock=null,timeZone=null,snapshot=null}={}){
   this.clock=clock;this.timeZone=timeZone;this.random=random;this.onChange=onChange;this.wallNow=now;this.time=0;this.room='outside';this.auto=true;this.reduced=false;this.paused=false;this.disposed=false;this.blocked=[];this.obstacles={outside:[],inside:[]};this.selected='both';this.lastMeeting=-60000;
   this.characters={capi:{id:'capi',x:3,y:3,room:'outside',action:'idle',since:0,until:4500,path:[],recent:[]},capibella:{id:'capibella',x:6,y:3,room:'outside',action:'read',since:0,until:11000,path:[],recent:[]}};
   this.restore(snapshot);
  }
  hour(){return hourAt(this.clock?this.clock():this.wallNow+this.time,this.timeZone);}
  active(){return Object.values(this.characters).filter(a=>this.selected==='both'||this.selected===a.id);}
  visible(){return this.active().filter(a=>a.room===this.room);}
  restore(snapshot){
   for(const [id,s]of Object.entries(snapshot?.characters||{})){
    if(!this.characters[id]||!Number.isFinite(s.x)||!Number.isFinite(s.y)||s.x<0||s.x>9||s.y<0||s.y>5||!['inside','outside'].includes(s.room))continue;
    Object.assign(this.characters[id],{x:s.x,y:s.y,room:s.room,action:'idle',since:0,until:4000});
   }
  }
  snapshot(){return{schema:1,characters:Object.fromEntries(Object.entries(this.characters).map(([id,a])=>[id,{x:Math.round(a.x*100)/100,y:Math.round(a.y*100)/100,room:a.room}]))};}
  set(a,action,duration=8000){a.action=action;a.since=this.time;a.until=this.time+duration;a.path=[];delete a.nextRoom;a.recent.push(action);a.recent=a.recent.slice(-3);this.onChange(a);}
  solids(room){return [...this.obstacles[room],...(room===this.room?this.blocked:[])];}
  safePositions(){for(const a of this.active()){if(!this.solids(a.room).some(p=>same(p,a)))continue;for(let y=2;y<6;y++){let found=false;for(let x=0;x<10;x++){if(!this.solids(a.room).some(p=>same(p,{x,y}))&&!this.active().some(b=>b!==a&&b.room===a.room&&same(b,{x,y}))){a.x=x;a.y=y;found=true;break;}}if(found)break;}}}
  go(a,target,next='idle'){
   const other=this.active().filter(b=>b!==a&&b.room===a.room).map(b=>b.path.length?b.path[b.path.length-1]:({x:Math.round(b.x),y:Math.round(b.y)}));
   const route=path(a,target,[...this.solids(a.room),...other]);if(!route)return false;
   delete a.nextRoom;a.next=next;
   if(this.reduced){a.x=target.x;a.y=target.y;this.set(a,next);return true;}
   if(!route.length){this.set(a,next);return true;}
   a.path=route;a.action=['read','sleep','seated','sit'].includes(a.action)?'stand':'walk';a.since=this.time;a.until=this.time+850;this.onChange(a);return true;
  }
  enter(a,room){
   if(a.room===room)return true;
   if(this.reduced){a.room=room;a.x=a.id==='capi'?3:6;a.y=2;this.set(a,'idle');return true;}
   const door=a.room==='outside'?{x:2,y:0}:{x:4,y:0};if(!this.go(a,door,'idle')){a.pendingRoom=room;this.set(a,'idle',1500);return true;}
   if(!a.path.length){a.room=room;a.x=a.id==='capi'?3:6;a.y=0;this.set(a,'idle');return true;}
   delete a.pendingRoom;a.nextRoom=room;return true;
  }
  command(id,kind,target){
   const a=this.characters[id];if(!a||this.disposed||!this.active().includes(a))return false;
   delete a.pendingRoom;
   if(kind==='enter')return ['outside','inside'].includes(target)&&this.enter(a,target);
   if(a.room!==this.room)return false;
   if(kind==='call')return this.go(a,target,'wave');
   if(kind==='reflect')return a.room==='outside'&&this.go(a,{x:7,y:4},'reflect');
   if(kind==='water')return a.room==='outside'&&this.go(a,{x:5,y:4},'water');
   if(kind==='read')return this.go(a,{x:id==='capi'?3:6,y:3},'read');
   if(kind==='rest')return this.go(a,{x:id==='capi'?2:7,y:3},'sit');
   if(kind==='walk'){for(let i=0;i<8;i++)if(this.go(a,{x:Math.floor(this.random()*10),y:1+Math.floor(this.random()*5)},'idle'))return true;return false;}
   if(kind==='together'){
    if(this.visible().length!==2)return false;
    const one=this.go(this.characters.capi,{x:4,y:2},'wave'),two=this.go(this.characters.capibella,{x:6,y:2},'wave');
    if(one&&two)this.lastMeeting=this.time;return one&&two;
   }
   if(['wave','idle','celebrate'].includes(kind)){this.set(a,kind,5000);return true;}return false;
  }
  choose(a){
   const hour=this.hour();
   if(this.time-this.lastMeeting>60000&&this.visible().length===2&&this.random()<.15&&this.command(a.id,'together'))return;
   let pool=hour<6||hour>=22?['rest','rest','read']:hour<10?['water','water','walk','read']:hour<18?['walk','read','water','reflect','rest']:['rest','read','walk'];
   if(a.room==='inside')pool=pool.filter(k=>!['water','reflect'].includes(k));
   const map={reflect:'reflect',water:'water',read:'read',rest:'seated',walk:'walk'},fresh=pool.filter(k=>!a.recent.includes(map[k]));const options=fresh.length?fresh:pool;
   // Hidden-room actors settle without spawning a background animation loop.
   if(a.room!==this.room){this.set(a,'idle',12000);return;}
   if(!this.command(a.id,options[Math.floor(this.random()*options.length)]))this.set(a,'idle',4000);
  }
  tick(ms){
   if(this.paused||this.disposed)return;const dt=Math.max(0,Math.min(100,ms));this.time+=dt;
   for(const a of this.active()){
    if(this.reduced)continue;
    if(a.pendingRoom&&a.action==='idle'&&this.time>=a.until){this.enter(a,a.pendingRoom);continue;}
    if(a.action==='stand'&&this.time>=a.until){a.action=a.path.length?'walk':'idle';a.since=this.time;}
    if(a.action==='walk'&&a.path.length){
     const p=a.path[0];if(this.solids(a.room).some(b=>same(b,p))){this.set(a,'idle',2000);continue;}
     const dx=p.x-a.x,dy=p.y-a.y,d=Math.hypot(dx,dy),step=dt/1100;if(Math.abs(dx)>.01)a.left=dx<0;
     if(d<=step){a.x=p.x;a.y=p.y;a.path.shift();}else{a.x+=dx/d*step;a.y+=dy/d*step;}
     if(!a.path.length){const nextRoom=a.nextRoom,next=a.next||'idle';if(nextRoom){a.room=nextRoom;a.x=a.id==='capi'?3:6;a.y=0;}this.set(a,nextRoom?'idle':next,10000);}
    }else if(this.time>=a.until){
     if(a.action==='sit'){const hour=this.hour();this.set(a,hour<6||hour>=22?'sleep':'seated',16000);continue;}
     if(this.auto)this.choose(a);else this.set(a,'idle');
    }
   }
  }
  frame(a){const s=actions[a.action]||actions.idle,i=this.reduced?0:Math.floor(Math.max(0,this.time-a.since)*s.fps/1000);return{atlas:s.atlas,index:s.frames[s.loop?i%s.frames.length:Math.min(i,s.frames.length-1)]};}
  dispose(){this.disposed=true;this.paused=true;for(const a of Object.values(this.characters))a.path=[];}
 }
 return{actions,path,hourAt,sceneAt,Engine};
});
