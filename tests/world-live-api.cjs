const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),net=require('node:net'),{spawn}=require('node:child_process');
test('Mundo no SQLite: XP atômico, upload adulterado, memória, reinício e desligamento',{timeout:20000},async()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'capilux-live-api-')),root=path.join(__dirname,'..');let child;
 const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});}),base='http://127.0.0.1:'+port;
 async function start(){child=spawn(process.execPath,['server/http.cjs'],{cwd:root,env:{...process.env,FINAN_HOME:home,FINAN_PORT:String(port)},stdio:['ignore','pipe','pipe']});let detail='';child.stderr.on('data',b=>detail+=b);await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Servidor não iniciou: '+detail)),5000);child.stdout.once('data',()=>{clearTimeout(timer);resolve();});child.once('exit',()=>{clearTimeout(timer);reject(Error(detail));});});}
 async function stop(){if(!child||child.exitCode!==null)return;const p=new Promise(resolve=>child.once('exit',resolve));child.kill('SIGTERM');await p;}
 try{
  await start();const master=fs.readFileSync(path.join(home,'access.key'),'utf8').trim();
  async function api(target,body){const r=await fetch(base+'/api/'+target,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+master,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});return{status:r.status,data:await r.json()};}
  let v=(await api('state')).data;
  let result=await api('world',{action:'enabled',enabled:true,timeZone:'America/Sao_Paulo',confirm:true,rev:v.rev});assert.equal(result.status,200);assert.equal(result.data.world.progress.xp,0);
  result=await api('world',{action:'check-in',confirm:true,rev:result.data.rev});assert.equal(result.data.world.progress.xp,5);
  result=await api('world',{action:'check-in',confirm:true,rev:result.data.rev});assert.equal(result.data.world.progress.xp,5);
  result=await api('world',{action:'resist-spending',confirm:true,rev:result.data.rev});assert.equal(result.data.world.progress.xp,7);
  result=await api('world',{action:'resist-spending',confirm:true,rev:result.data.rev});assert.equal(result.data.world.progress.xp,7);
  result=await api('world',{action:'routine',preferences:{timeZone:'Asia/Tokyo'},confirm:true,rev:result.data.rev});assert.equal(result.status,200);
  result=await api('world',{action:'style',style:'auto',confirm:true,rev:result.data.rev});assert.equal(result.status,200);
  v=(await api('state')).data;v.state.journey.world.progress.xp=9999;
  v.state.manuais.push({id:'m:real',date:'2026-11-29',desc:'Mercado de teste',tipo:'Saída',cat:'ALIMENTAÇÃO',val:32,meio:'Pix'});
  assert.equal((await api('state',{state:v.state,rev:v.rev,confirm:true})).status,200);
  v=(await api('state')).data;assert.equal(v.state.journey.world.progress.xp,9);
  v.state.manuais[0].id='m:recriado';assert.equal((await api('state',{state:v.state,rev:v.rev,confirm:true})).status,200);
  v=(await api('state')).data;assert.equal(v.state.journey.world.progress.xp,9);
  result=await api('world',{action:'continuity',snapshot:{schema:1,characters:{capi:{x:2,y:3,room:'inside'}},celebratedLevel:1},confirm:true,rev:v.rev});assert.equal(result.status,200);
  assert.equal((await api('world',{action:'continuity',snapshot:{schema:1,characters:{}},confirm:true,rev:v.rev})).status,400,'revisão antiga não substitui memória');
  v=(await api('state')).data;v.state.journey.world.live.snapshot.characters.capi.x=9;
  assert.equal((await api('state',{state:v.state,rev:v.rev,confirm:true})).status,200);
  assert.equal((await api('world')).data.world.live.snapshot.characters.capi.x,2,'upload financeiro não sobrescreve memória recente');
  result=await api('world');assert.equal((await api('world',{action:'record',xp:500,confirm:true,rev:result.data.rev})).status,400);
  await stop();await start();result=await api('world');assert.equal(result.data.world.progress.xp,9);assert.equal(result.data.world.live.timeZone,'Asia/Tokyo');assert.equal(result.data.world.style,'auto');assert.equal(result.data.world.live.snapshot.characters.capi.room,'inside');
  result=await api('world',{action:'enabled',enabled:false,confirm:true,rev:result.data.rev});assert.equal(result.status,200);
  v=(await api('state')).data;v.state.manuais.push({id:'m:while-off',date:'2026-11-29',desc:'Outro teste',tipo:'Saída',cat:'ALIMENTAÇÃO',val:50,meio:'Pix'});
  assert.equal((await api('state',{state:v.state,rev:v.rev,confirm:true})).status,200);
  v=(await api('state')).data;result=await api('world',{action:'enabled',enabled:true,confirm:true,rev:v.rev});assert.equal(result.status,200);assert.equal(result.data.world.progress.xp,9);
 }finally{await stop();fs.rmSync(home,{recursive:true,force:true});}
});
