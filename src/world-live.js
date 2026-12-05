(function(){
 'use strict';
 const U=FinanUI,n=U.node,b=U.button,R=FinanWorldRoutine;
 const files=['capi_movimento','capibella_movimento','capi_atividades','capibella_atividades','arvores_vento','jardim_detalhes','agua_casa_luz','jardim_fundo_dia'];
 const labels={reflect:'observando seu reflexo na lagoa',idle:'observando o jardim',walk:'passeando',sit:'sentando',seated:'descansando',stand:'levantando',wave:'acenando',water:'cuidando das flores',read:'lendo',sleep:'cochilando',celebrate:'comemorando'};
 let imagePromise=null,active=null;const memories=new Map(),sessions=new Map();
 function images(){return imagePromise??=Promise.all(files.map(key=>new Promise((resolve,reject)=>{const image=new Image();let png=false;image.onload=()=>resolve([key,image]);image.onerror=()=>{if(!png){png=true;image.src='assets/world-live/'+key+'.png';return;}reject(Error('Não foi possível carregar os sprites. Conecte e abra o mundo novamente.'));};image.src='assets/world-live/'+key+'.webp';}))).then(rows=>Object.fromEntries(rows)).catch(e=>{imagePromise=null;throw e;});}
 function mount(fallback,{world,room='outside',source='local',readOnly=false,onPreference=()=>{},onSnapshot=()=>{},art=()=>null,editing=false,selectedItem=null,onEditing=()=>{},onPlace=()=>{}}={}){
  const principal=window.finanConnection?.principal,key=source+':'+(principal?.serverId||'local')+':'+(principal?.userId||'local');
  const restored=memories.get(key)||world.live?.snapshot;
  const engine=new R.Engine({snapshot:restored,clock:Date.now,timeZone:world.live?.timeZone||world.progress?.zone,onChange:a=>{if(a.id===selected)describe();}});
  const names={capi:world.characters.capi,capibella:world.characters.capibella};
  const session=sessions.get(key)||{};if(session.runtime){engine.time=session.runtime.time;for(const [id,actor]of Object.entries(session.runtime.characters))if(engine.characters[id])Object.assign(engine.characters[id],actor);}let userPaused=session.paused===true;engine.paused=editing||userPaused;engine.room=room;engine.selected=world.characters.presence==='off'?'none':world.characters.selected;
  engine.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||world.live?.motion===false;
  for(const p of world.placements||[])engine.obstacles[p.room].push({x:p.x,y:p.y});
  engine.obstacles.outside.push({x:8,y:5},{x:9,y:5},{x:8,y:4},{x:9,y:4});engine.safePositions();
  let selected=engine.active().some(a=>a.id===session.selected)?session.selected:engine.active()[0]?.id||'capi',disposed=false,im=null,raf=null,last=null,bubbleUntil=0,lastSave=0,lastDraw=0;
  let topics=world.live?.rememberTalk?(restored?.topics||[]).slice(-20):[],celebratedLevel=restored?.celebratedLevel||0;
  const wrap=n('section',{class:'wl-stage','aria-label':'Mundo Vivo dos Capis'}),viewport=n('div',{class:'wl-viewport'}),canvas=n('canvas',{width:1000,height:800,role:'img','aria-label':'Jardim interativo. Selecione um personagem e uma atividade nos controles abaixo.'});
  const speech=n('p',{class:'wl-speech','aria-live':'polite'}),status=n('p',{role:'status',class:'wl-status'}),tools=n('div',{class:'wl-tools'}),controls=n('div',{class:'wl-actions'}),conversations=n('div',{class:'wl-actions',hidden:true});
  const activities=n('div',{class:'wl-actions',id:'worldActivities',hidden:!session.activities}),actionButtons=[];fallback.hidden=true;fallback.before(wrap);const loading=n('p',{class:'wl-loading',text:'Preparando seu cantinho…',role:'status'});viewport.append(canvas,loading);wrap.append(viewport,tools,controls,status,speech,activities,conversations);
  const ctx=canvas.getContext('2d'),select=n('select',{'aria-label':'Personagem para interagir'}),pause=b('Pausar',()=>{userPaused=!userPaused;engine.paused=editing||userPaused;pause.textContent=userPaused?'Retomar':'Pausar';pause.setAttribute('aria-pressed',String(userPaused));last=null;if(engine.paused&&raf!==null){cancelAnimationFrame(raf);raf=null;render();}else queue();});
  pause.textContent=userPaused?'Retomar':'Pausar';pause.setAttribute('aria-pressed',String(userPaused));for(const a of engine.active())select.append(n('option',{value:a.id,text:names[a.id]}));select.value=selected;select.onchange=()=>{selected=select.value;describe();};select.hidden=pause.hidden=editing;tools.append(select,pause);
  const follow=b('Acompanhar personagem',()=>onPreference({room:engine.characters[selected].room}));follow.hidden=true;tools.append(follow);
  const bring=b(room==='inside'?'Chamar para casa':'Chamar para o jardim',()=>{for(const a of engine.active())engine.command(a.id,'enter',room);say('Já estamos indo até aí.');resume();});bring.hidden=true;tools.append(bring);
  function describe(){const a=engine.characters[selected];if(!a)return;talk.disabled=more.disabled=engine.selected==='none'||a.room!==room;if(editing){follow.hidden=bring.hidden=true;status.textContent='Escolha um objeto no inventário e posicione na grade ou use coluna e linha.';return;}follow.hidden=a.room===room||engine.selected==='none';bring.hidden=engine.active().every(c=>c.room===room)||engine.selected==='none';for(const [button,kind]of actionButtons)button.disabled=engine.selected==='none'||a.room!==room||(['water','reflect'].includes(kind)&&room==='inside')||(kind==='together'&&engine.visible().length<2);if(engine.selected==='none'){status.textContent='A presença dos personagens está desligada. Ative em Ajustes → Nomes e presença dos personagens.';return;}status.textContent=names[selected]+' · '+(a.room===room?(labels[a.action]||'no mundo'):(a.room==='inside'?'está em casa':'está no jardim'))+(readOnly?' · interação temporária, sem conexão':'');}
  function say(text){speech.textContent=text;bubbleUntil=engine.time+6500;}
  function resume(){userPaused=false;engine.paused=editing;pause.setAttribute('aria-pressed','false');pause.textContent='Pausar';last=null;queue();}
  const messages={reflect:'Vou observar meu reflexo na lagoa.',wave:'Que bom te ver por aqui!',idle:'Um carinho e um momento de calma. ♡',water:'Vou cuidar das flores.',read:'Uma boa leitura combina com este cantinho.',rest:'Vou descansar um pouquinho.',walk:'Vamos passear!',together:'Vamos nos encontrar no jardim.'};
  for(const [kind,text]of [['wave','Cumprimentar'],['idle','Fazer carinho'],['water','Regar'],['reflect','Olhar o reflexo'],['read','Ler'],['rest','Descansar'],['walk','Passear'],['together','Encontro']]){
   const button=b(text,()=>{const ok=engine.command(selected,kind);say(ok?messages[kind]:'Escolha um lugar livre ou chame os personagens para este ambiente.');describe();resume();});button.disabled=engine.selected==='none'||(['water','reflect'].includes(kind)&&room==='inside')||(kind==='together'&&engine.active().length<2);if(kind==='together'&&engine.active().length<2)continue;actionButtons.push([button,kind]);(kind==='wave'?controls:activities).append(button);
  }
  if(editing){controls.hidden=activities.hidden=conversations.hidden=true;const columns=n('select',{'aria-label':'Coluna do objeto'}),rows=n('select',{'aria-label':'Linha do objeto'});for(let x=0;x<10;x++)columns.append(n('option',{value:String(x),text:'Coluna '+(x+1)}));for(let y=0;y<6;y++)rows.append(n('option',{value:String(y),text:'Linha '+(y+1)}));const place=b('Posicionar objeto',()=>onPlace(Number(columns.value),Number(rows.value)));place.disabled=readOnly;tools.append(columns,rows,place,b('Encerrar decoração',()=>onEditing(false)));status.textContent='Selecione um objeto no inventário e toque em uma célula, ou use coluna e linha.';}
  const talk=b('Conversar',()=>{conversations.hidden=!conversations.hidden;talk.setAttribute('aria-expanded',String(!conversations.hidden));}),more=b('Atividades',()=>{activities.hidden=!activities.hidden;more.setAttribute('aria-expanded',String(!activities.hidden));});more.setAttribute('aria-controls','worldActivities');more.setAttribute('aria-expanded',String(!activities.hidden));talk.setAttribute('aria-expanded','false');talk.disabled=more.disabled=engine.selected==='none';controls.append(talk,more);
  for(const [topic,title,text]of [['garden','Sobre o jardim','O vento, as flores e uma pausa tranquila: nosso jardim acompanha seu ritmo.'],['progress','Sobre minha jornada','Cada ação conferida pode trazer experiência. Não é preciso gastar dinheiro nem entrar todos os dias.'],['learning','Uma descoberta','Um reembolso vinculado recupera parte de uma despesa. Ele não é um salário novo.']])conversations.append(b(title,()=>{say(text);engine.command(selected,'wave');if(world.live?.rememberTalk){topics.push(topic);topics=topics.slice(-20);persist();}resume();}));
  function metadata(key,index){const [id,kind]=key.split('_'),data=window.FINAN_WORLD_FRAMES;return data?.characters?.[id]?.[kind]?.frames?.[index]||data?.scenery?.[key]?.frames?.[index];}
  function frame(key,index,x,y,size,{center=false,jump=false,mirror=false}={}){
   const image=im[key];if(!image)return;const meta=metadata(key,index),c=index%4,r=Math.floor(index/4),rect=meta?.rect||[Math.round(c*image.width/4),Math.round(r*image.height/4),Math.round((c+1)*image.width/4)-Math.round(c*image.width/4),Math.round((r+1)*image.height/4)-Math.round(r*image.height/4)];
   const [sx,sy,sw,sh]=rect,box=meta?.visibleBounds||[0,0,sw,sh],anchor=meta?.anchor||[(box[0]+box[2])/2,box[3]],scale=size/sw,ax=center?(box[0]+box[2])/2:anchor[0],ay=center?(box[1]+box[3])/2:anchor[1];
   ctx.save();ctx.translate(x,y-(jump?13:0));if(mirror)ctx.scale(-1,1);ctx.drawImage(image,sx,sy,sw,sh,-ax*scale,-ay*scale,sw*scale,sh*scale);ctx.restore();
  }
  const vectors={};for(const shape of ['chair','table','lamp','books','bench','kite']){const svg=art(shape);if(!svg)continue;const image=new Image();image.onload=()=>{vectors[shape]=image;};image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));}
  function vector(shape,x,y,size){if(vectors[shape])ctx.drawImage(vectors[shape],x-size/2,y-size,size,size);}
  function env(name,row,x,y,size,phase=0){const windy=world.live?.wind!==false&&!engine.reduced,index=windy?[0,1,2,3,2,1][Math.floor((engine.time+phase)/650)%6]:0;frame(name,row*4+index,x,y,size);}
  function render(){
   if(!im||disposed)return;ctx.clearRect(0,0,1000,800);
   if(room==='outside'){
    ctx.drawImage(im.jardim_fundo_dia,0,0,1000,800);env('arvores_vento',1,95,330,260);env('arvores_vento',2,865,415,360,900);env('arvores_vento',0,670,300,175,1200);frame('agua_casa_luz',8,300,360,290);env('arvores_vento',3,445,390,140,500);env('jardim_detalhes',1,620,710,150);env('jardim_detalhes',0,45,790,130,400);frame('agua_casa_luz',engine.reduced?0:Math.floor(engine.time/350)%8,835,790,260);
   }else{
    const wall=ctx.createLinearGradient(0,0,0,420);wall.addColorStop(0,'#f6e8ca');wall.addColorStop(1,'#e1ceac');ctx.fillStyle=wall;ctx.fillRect(0,0,1000,420);ctx.fillStyle='#bc956b';ctx.fillRect(0,420,1000,380);ctx.strokeStyle='#a17e59';ctx.lineWidth=3;
    for(let y=455;y<800;y+=60){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(1000,y);ctx.stroke();}ctx.fillStyle='#f0d292';ctx.beginPath();ctx.ellipse(500,610,240,105,0,0,Math.PI*2);ctx.fill();frame('agua_casa_luz',12+(engine.reduced?0:Math.floor(engine.time/1000)%4),700,310,185);ctx.fillStyle='#8f6748';ctx.fillRect(130,170,125,250);ctx.fillStyle='#edcc85';ctx.beginPath();ctx.arc(225,305,8,0,Math.PI*2);ctx.fill();vector('books',350,340,105);vector('lamp',470,340,100);
   }
   const props=(world.placements||[]).filter(p=>p.room===room).map(p=>({type:'prop',y:p.y,p}));const actors=engine.visible().map(a=>({type:'actor',y:a.y,a}));
   for(const entry of [...props,...actors].sort((a,b)=>a.y-b.y)){
    if(entry.type==='prop'){const p=entry.p,item=world.catalog.find(i=>i.id===p.id),x=60+p.x*95,y=420+p.y*65;
     if(item?.shape==='plant'||item?.shape==='tree')env('arvores_vento',item.shape==='tree'?1:0,x,y,item.shape==='tree'?175:115);
     else if(item?.shape==='shrub')env('arvores_vento',3,x,y,130);else if(item?.shape==='flowers')env('jardim_detalhes',1,x,y,110);
     else if(item?.shape==='pond')frame('agua_casa_luz',engine.reduced?0:Math.floor(engine.time/350)%8,x,y,140);else vector(item?.shape,x,y,85);
    }else{const a=entry.a,f=engine.frame(a),x=60+a.x*95,y=420+a.y*65;frame(a.id+'_'+f.atlas,f.index,x,y,250,{mirror:a.left,jump:a.action==='celebrate'&&f.index===14});
     if(a.action==='reflect'&&room==='outside'){ctx.save();ctx.beginPath();ctx.ellipse(835,755,95,30,0,0,Math.PI*2);ctx.clip();ctx.globalAlpha=.25;ctx.translate(810,724);ctx.scale(.6,-.28);frame(a.id+'_'+f.atlas,f.index,0,0,250,{mirror:a.left});ctx.restore();}
     ctx.fillStyle='#fffbe8e8';ctx.beginPath();ctx.roundRect(x-73,y+6,146,28,13);ctx.fill();ctx.fillStyle='#134e4a';ctx.font='600 20px system-ui';ctx.textAlign='center';ctx.fillText(names[a.id],x,y+27);
     const charm=world.accessories?.[a.id];if(charm==='flower-charm')frame('jardim_detalhes',4,x+45,y-88,35);else if(charm==='book-charm')vector('books',x+45,y-80,35);
    }
   }
   if(room==='outside'&&world.live?.wind!==false&&!engine.reduced){frame('jardim_detalhes',12+[0,1,2,3,2,1][Math.floor(engine.time/130)%6],600+Math.sin(engine.time/2400)*90,500+Math.cos(engine.time/1800)*25,44,{center:true});frame('jardim_detalhes',8+Math.floor(engine.time/400)%4,100+(engine.time/35)%770,330+(engine.time/60)%210,24,{center:true});}
   const style=world.style==='auto'?R.sceneAt(engine.hour()):world.style;
   if(style!=='meadow'){ctx.fillStyle=style==='night'?'#09234980':'#d5803429';ctx.fillRect(0,0,1000,800);}
   if(editing){ctx.strokeStyle='#134e4a66';ctx.lineWidth=2;for(let x=0;x<10;x++)for(let y=0;y<6;y++){ctx.strokeRect(12.5+x*95,387.5+y*65,95,65);}ctx.fillStyle='#fffbe9e8';ctx.fillRect(130,25,740,60);ctx.fillStyle='#134e4a';ctx.font='600 23px system-ui';ctx.textAlign='center';ctx.fillText('Posicionar: '+(world.catalog.find(i=>i.id===selectedItem)?.name||'escolha um objeto'),500,63);}
   if(engine.time>bubbleUntil)speech.textContent='';
  }
  function current(){return !disposed&&!document.hidden&&location.hash==='#world'&&wrap.isConnected;}
  function snapshot(){const value=engine.snapshot();value.celebratedLevel=celebratedLevel;if(world.live?.rememberTalk)value.topics=topics.slice(-20);return value;}
  function persist(){const value=snapshot();memories.set(key,value);if(!readOnly)Promise.resolve(onSnapshot(value)).catch(()=>{});}
  function queue(){if(raf===null&&current()&&!engine.paused)raf=requestAnimationFrame(tick);}
  function tick(now){raf=null;if(!current()){last=null;return;}if(last!==null){let dt=Math.min(1000,Math.max(0,now-last));while(dt>0){const step=Math.min(100,dt);engine.tick(step);dt-=step;}}last=now;if(now-lastDraw>32){render();lastDraw=now;}if(engine.time-lastSave>15000){lastSave=engine.time;persist();}queue();}
  canvas.onclick=event=>{
   if(!im)return;const rect=canvas.getBoundingClientRect(),px=(event.clientX-rect.left)*1000/rect.width,py=(event.clientY-rect.top)*800/rect.height;
   if(editing){if(readOnly)return;const x=Math.round((px-60)/95),y=Math.round((py-420)/65);if(x>=0&&x<10&&y>=0&&y<6)onPlace(x,y);return;}
   const hit=engine.visible().find(a=>Math.abs(px-(60+a.x*95))<95&&py<420+a.y*65&&py>190+a.y*65);
   if(hit){selected=hit.id;select.value=selected;engine.command(selected,'wave');say('Olá! Escolha uma atividade para '+names[selected]+'.');describe();}
   else if(py>=390){const ok=engine.command(selected,'call',{x:Math.max(0,Math.min(9,Math.round((px-60)/95))),y:Math.max(0,Math.min(5,Math.round((py-420)/65)))});say(ok?'Já vou até aí!':'Esse lugar está ocupado. Escolha um espaço livre.');}resume();
  };
  function visibility(){last=null;if(!current()){if(raf!==null)cancelAnimationFrame(raf);raf=null;persist();}else queue();}
  document.addEventListener('visibilitychange',visibility);
  images().then(value=>{
   if(disposed)return;im=value;loading.remove();fallback.hidden=true;wrap.classList.add('ready');describe();
   if(!editing&&(world.progress?.level||1)>celebratedLevel){celebratedLevel=world.progress?.level||1;for(const a of engine.visible())engine.set(a,'celebrate',3500);say(celebratedLevel>1?'Novo nível! Sua próxima decoração já está disponível.':'Bem-vindo ao seu cantinho!');persist();}
   render();queue();
  }).catch(e=>{if(disposed)return;loading.remove();fallback.hidden=false;canvas.hidden=true;controls.hidden=activities.hidden=conversations.hidden=true;status.textContent=e.message+' O cenário anterior foi preservado.';});
  const api={engine,snapshot,dispose({persist:save=false}={}){if(disposed)return;const value=snapshot();memories.set(key,value);sessions.set(key,{selected,paused:userPaused,activities:!activities.hidden,runtime:save?null:{time:engine.time,characters:JSON.parse(JSON.stringify(engine.characters))}});if(save&&!readOnly)Promise.resolve(onSnapshot(value)).catch(()=>{});disposed=true;if(raf!==null)cancelAnimationFrame(raf);engine.dispose();document.removeEventListener('visibilitychange',visibility);if(active===api)active=null;}};active=api;
  return api.dispose;
 }
 window.FinanWorldLive={mount,clear(){active?.dispose();sessions.clear();memories.clear();},inspect(){return active?{snapshot:active.snapshot(),selected:active.engine.selected,room:active.engine.room,paused:active.engine.paused,visible:active.engine.visible().map(a=>({id:a.id,action:a.action,x:a.x,y:a.y}))}:null;}};
})();
