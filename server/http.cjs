const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const {timingSafeEqual}=require("node:crypto");
const vault=require("./store.cjs");
const {initial,createEngine}=require("./engine.cjs");
const root=path.join(__dirname,"..");
try{require("node:os").setPriority(0,10);}catch{}
vault.setup();
const releaseMaintenance=require("./maintenance.cjs").acquire("start");process.once("exit",releaseMaintenance);
const releaseServer=require("./maintenance.cjs").acquireServer();process.once("exit",releaseServer);
const store=vault.openStore(initial);
const sharedPool={active:new Map(),drainers:new Set()};
const engine=createEngine(store,{pool:sharedPool,onImport:()=>{family.syncSources("owner");family.syncPersonal("owner");},beforeAnalysis:()=>family.syncPersonal("owner"),resolveScope:(scope,m)=>family.analysis("owner",scope.familyId,m),beforeScope:(scope,id)=>{if(id===4)family.syncSources("owner");}});
const learning=require("./learning.cjs");
const operations=require("./operations.cjs");
store.update(v=>learning.init(v));
const port=Number(process.env.FINAN_PORT||8793);
const origin="http://127.0.0.1:"+port;
const token=()=>vault.secret(vault.authPath);
const oauth = require("./oauth.cjs").createOAuth(store, origin);
const drive = require("./drive.cjs");
drive.configure(oauth,store);
const identityStore=vault.openStore(()=>({}),{profileId:"identity"});
const profiles=require("./profiles.cjs").createProfiles(identityStore);
const runtimes=new Map([["owner",{store,engine,oauth}]]),oauthProfiles=new Map();
function runtimeFor(userId){
 if(!profiles.active(userId))throw Error("Identidade revogada.");
 if(!runtimes.has(userId)){
  const scoped=vault.openStore(initial,{profileId:userId});scoped.update(v=>learning.init(v));
  const authorization=require("./oauth.cjs").createOAuth(scoped,origin);drive.configure(authorization,scoped);
  runtimes.set(userId,{store:scoped,engine:createEngine(scoped,{pool:sharedPool,onImport:()=>{family.syncSources(userId);family.syncPersonal(userId);},beforeAnalysis:()=>family.syncPersonal(userId),resolveScope:(scope,m)=>family.analysis(userId,scope.familyId,m),beforeScope:(scope,id)=>{if(id===4)family.syncSources(userId);}}),oauth:authorization});
 }
 return runtimes.get(userId);
}
const familyStore=vault.openStore(()=>({}),{profileId:"family"});
const family=require("./family.cjs").createFamily(familyStore,profiles,id=>runtimeFor(id).store);
const sessions=require("./session.cjs").createSessions({home:vault.home,master:token,port,authenticate:b=>profiles.authenticate({...b,name:b.profileName||b.name}),isUserActive:profiles.active,identifyUser:b=>profiles.lookup(b.username)?.id});
async function rawBody(req,limit=12*1024*1024){
 if(req.finanBody)return req.finanBody;
 if(Number(req.headers["content-length"]||0)>limit)throw Error("Requisição acima do limite.");
 let length=0;const chunks=[];for await(const chunk of req){length+=chunk.length;if(length>limit)throw Error("Requisição acima do limite.");chunks.push(chunk);}return req.finanBody=Buffer.concat(chunks);
}
async function body(req){return JSON.parse((await rawBody(req)).toString()||"{}");}
const server=http.createServer(async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Referrer-Policy","no-referrer");
  res.setHeader("X-Frame-Options","DENY");
  const reply=(status,data)=>{if(status>=400&&!req.complete)res.setHeader("Connection","close");res.writeHead(status,{"Content-Type":"application/json; charset=utf-8"});res.end(JSON.stringify(data));};
  try {
    const denied=sessions.cors(req,res);if(denied)return reply(denied.status,denied.status===204?undefined:denied);
    const url=new URL(req.url,origin);
    if (req.method === "GET" && url.pathname === "/oauth/callback") {
      const cookie = String(req.headers.cookie || "").split(";").map(part=>part.trim()).find(part=>part.startsWith("finan-oauth="))?.slice(12);
      const pending=oauthProfiles.get(cookie);if(!pending||pending.expires<Date.now())throw Error("Retorno OAuth sem perfil autorizado.");oauthProfiles.delete(cookie);await runtimeFor(pending.userId).oauth.callback(url.searchParams,cookie);
      res.writeHead(303, {"Location":"/#inteligencia","Set-Cookie":"finan-oauth=; HttpOnly; SameSite=Lax; Path=/oauth/; Max-Age=0"});
      return res.end();
    }
    if(url.pathname.startsWith("/api/")){
      if(req.method==="GET"&&url.pathname==="/api/connection")return reply(200,sessions.metadata(req,url.searchParams.get("challenge")));
      if(req.method==="POST"&&url.pathname==="/api/session"){
        const b=JSON.parse((await rawBody(req,8192)).toString()||"{}");const result=sessions.pair(req,b);return reply(result.status,result);
      }
      const invalidCredential=sessions.precheck(req);if(invalidCredential){if(invalidCredential.status===429)res.setHeader("Retry-After","60");return reply(invalidCredential.status,invalidCredential);}
      const requestBody=req.method==="POST"?await rawBody(req,url.pathname==="/api/restore"?vault.MAX_STATE+28:12*1024*1024):Buffer.alloc(0);
      const authorization=sessions.authorize(req,requestBody);if(authorization.status){if(authorization.status===429)res.setHeader("Retry-After","60");return reply(authorization.status,authorization);}
      const {store,engine,oauth}=runtimeFor(authorization.userId);
      if(!url.pathname.startsWith('/api/family')&&/state|status|analysis|report|assistant|run|forecast|simulation/.test(url.pathname))family.syncPersonal(authorization.userId);
      if(req.method==='GET'&&url.pathname==='/api/family/budget-links'){family.syncPersonal(authorization.userId);const v=store.read();return reply(200,{links:v.state.familyCashLinks||[],costs:v.state.familyCashCosts||[],rev:v.rev});}
      if(req.method==="GET"&&url.pathname==="/api/family/available"){const month=url.searchParams.has("month")?Number(url.searchParams.get("month")):require("./core.cjs").monthIndex(new Date());if(!Number.isInteger(month)||month<22800||month>26400)throw Error("Período inválido.");return reply(200,{transactions:require("./core.cjs").snapshot(store.read().state,month).rawItems.filter(i=>!i.ign).slice(-100).map(i=>({id:i.id,description:i.desc,cents:Math.round(i.val*100),date:require("./core.cjs").isoD(i.date)}))});}
      if(req.method==="GET"&&url.pathname==="/api/family")return reply(200,family.view(authorization.userId,url.searchParams.get("id")||undefined,url.searchParams.has("month")?Number(url.searchParams.get("month")):undefined));
      if(req.method==='POST'&&url.pathname==='/api/family/simulate')return reply(200,family.simulate(authorization.userId,await body(req)));
      if(req.method==='POST'&&url.pathname==='/api/family/run'){const b=await body(req);if(!b.confirm)throw Error('Confirme a execução.');return reply(202,{id:engine.enqueue(b.agent,b.month,undefined,undefined,undefined,{familyId:b.groupId})});}
      if(req.method==='POST'&&url.pathname==='/api/family/feedback')return reply(200,family.feedback(authorization.userId,await body(req)));
      if(req.method==='GET'&&url.pathname==='/api/family/analysis'){const m=Number(url.searchParams.get('month')),id=Number(url.searchParams.get('agent'));if(!Number.isInteger(id)||id<1||id>12)throw Error('Agente inválido.');const v=family.analysis(authorization.userId,url.searchParams.get('id'),m);return reply(200,require('./engine.cjs').analyze(v,id,m));}
      if(req.method==='GET'&&url.pathname==='/api/family/report'){const m=Number(url.searchParams.get('month')),v=family.analysis(authorization.userId,url.searchParams.get('id'),m),file=require('./reports.cjs').report(v,m,url.searchParams.get('format')||'html');res.writeHead(200,{'Content-Type':file.type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(file.bytes);}
      if(req.method==="POST"&&url.pathname==="/api/family")return reply(200,family.command(authorization.userId,await body(req)));
      if(req.method==="GET"&&url.pathname==="/api/offline/key")return reply(200,store.update(v=>{v.offlineKey??=require("node:crypto").randomBytes(32).toString("hex");return {key:v.offlineKey};}));
      if(req.method==="GET"&&url.pathname==="/api/profile")return reply(200,profiles.view(authorization.userId));
      if(req.method==="POST"&&url.pathname==="/api/profile"){
        const result=profiles.configure(authorization.userId,await body(req));sessions.revokeUser(authorization.userId,authorization.id);return reply(200,result);
      }
      if(req.method==="POST"&&url.pathname==="/api/profile/invite")return reply(201,profiles.invite(authorization.userId,await body(req)));
      if(req.method==="POST"&&url.pathname==="/api/profile/revoke"){
        const b=await body(req),result=profiles.revoke(authorization.userId,b);sessions.revokeUser(b.id);
        const rt=runtimes.get(b.id);if(rt)for(const j of rt.store.read().jobs)if(["fila","executando"].includes(j.status))rt.engine.cancel(j.id);
        return reply(200,result);
      }
      if(req.method==="POST"&&url.pathname==="/api/profile/invite/revoke")return reply(200,profiles.revokeInvite(authorization.userId,await body(req)));
      if(req.method==="GET"&&url.pathname==="/api/security/check")return reply(200,{protocol:1,serverId:sessions.serverId,sessionProof:true,corsOrigin:require("./session.cjs").SITE,remote:sessions.context(req).remote});
      if(req.method==="POST"&&url.pathname==="/api/security/rotate"){
        if(!authorization.master||sessions.context(req).remote)return reply(403,{error:"Rotacione pela autorização principal no servidor local."});const b=await body(req);if(b.confirm!=="ROTACIONAR")throw Error("Confirme a rotação e revogação de todos os dispositivos.");return reply(200,require("./security.cjs").rotate());
      }
      if(req.method==="GET"&&url.pathname==="/api/devices")return reply(200,{devices:sessions.devices(authorization.id,authorization.userId)});
      if(req.method==="POST"&&url.pathname==="/api/devices/revoke"){const b=await body(req);if(!b.confirm)throw Error("Confirme a revogação.");sessions.revoke(b.id,authorization.userId);return reply(200,{revoked:true});}
      if(req.method==='GET'&&url.pathname==='/api/world'){const v=store.read(),enabled=!!v.state.journey?.world.enabled;return reply(200,{world:require('./capi-world.cjs').view(v,enabled?family.worldEvidence(authorization.userId):[],enabled?family.worldGoals(authorization.userId):[]),rev:v.rev});}
      if(req.method==='POST'&&url.pathname==='/api/world'){const input=await body(req);return reply(200,store.update(v=>{const enabled=input.action==='enabled'?input.enabled:!!v.state.journey?.world.enabled;return require('./capi-world.cjs').command(v,input,enabled?family.worldEvidence(authorization.userId):[],enabled?family.worldGoals(authorization.userId):[]);}));}
      if(req.method==="GET"&&url.pathname==="/api/journey")return reply(200,require("./journey.cjs").view(store.read()));
      if(req.method==="POST"&&url.pathname==="/api/journey"){const input=await body(req);return reply(200,store.update(v=>require("./journey.cjs").command(v,input)));}
      if(req.method==="POST"&&url.pathname==="/api/journey/skill"){const b=await body(req);if(!b.confirm)throw Error("Confirme a execução da skill.");return reply(200,store.update(v=>require("./journey.cjs").execute(v,b.name,b.input,b.agent)));}
      if(req.method==="GET"&&url.pathname==="/api/status"){
        const v=store.read(),resources=require("./resources.cjs").snapshot(),limits=require("./resources.cjs").policy(v.settings,resources);return reply(200,{familySyncError:v.familySyncError||null,reportPreferences:require("./knowledge.cjs").value(v,11,"report:preferences",null),reportSchedules:v.reportSchedules||[],reportArchive:(v.reportArchive||[]).map(({html,...r})=>r),importMappings:v.importMappings||[],ai:require("./ai.cjs").publicConfig(v),priceHistory:v.priceHistory||[],priceWatches:v.priceWatches||[],household:v.household||[],debts:v.debts||[],debtBudget:v.debtBudget||0,notificationPrefs:v.notificationPrefs||null,notifications:v.notifications||[],savingsOutcomes:v.savingsOutcomes||[],resources,rev:v.rev,lastImport:v.lastImport,agents:v.agents.map(a=>({...a,...(a.id===10?{plannedPurchase:require('./journey.cjs').plannedPurchase(v)}:{}),skills:require("./skills.cjs").assigned(a.id),nextExecution:a.paused?null:(a.minutes??(a.id===12?1440:0))?new Date(Math.max(Date.now(),Date.parse(a.last||"1970-01-01")+(a.minutes??1440)*60000)).toISOString():null})),jobs:v.jobs,alerts:v.alerts,drive:{...require("./oauth.cjs").publicStatus(v),provider:drive.providerFor(store)||(require("./pluggy.cjs").configured(store)?"Open Finance (Meu Pluggy)":null),pluggy:{configured:require("./pluggy.cjs").configured(store),lastRead:v.drive.pluggyLastRead||null,error:v.drive.pluggyError||null},oauthConfigured:oauth.configured},learning:{...v.learning,statistics:learning.statistics(v),skills:require("./skills.cjs").learningSkills()},custom:v.custom,forecasts:v.forecasts,settings:v.settings,chat:v.chat,reminders:v.reminders||[],files:Object.values(v.files).map(({candidate,...file})=>file),concurrency:limits.concurrency,memory:process.memoryUsage().rss});
      }
      if (req.method === "POST" && url.pathname === "/api/oauth/start") {
        if(sessions.context(req).remote)throw Error("Autorize o Google Drive pela interface local do Termux para concluir o retorno OAuth no mesmo dispositivo.");
        const b = await body(req);
        if (!b.confirm) throw Error("Confirme o acesso mínimo aos arquivos autorizados no Drive.");
        const authorization = oauth.start();
        for(const [key,row]of oauthProfiles)if(row.expires<Date.now())oauthProfiles.delete(key);oauthProfiles.set(authorization.cookie,{userId:store.profileId,expires:Date.now()+300000});
        res.setHeader("Set-Cookie","finan-oauth="+authorization.cookie+"; HttpOnly; SameSite=Lax; Path=/oauth/; Max-Age=300");
        return reply(200, {url:authorization.url});
      }
      if (req.method === "POST" && url.pathname === "/api/oauth/disconnect") {
        const b=await body(req);if(!b.confirm)throw Error("Confirme a desconexão.");
        return reply(200, await oauth.disconnect());
      }
      if (req.method === "POST" && url.pathname === "/api/drive/folder") {
        const b=await body(req);if(!b.confirm)throw Error("Confirme a pasta.");
        return reply(200, await drive.selectFolder(store,b.id));
      }
      if(req.method==="POST"&&url.pathname==="/api/restore"){
        if(req.headers["x-finan-confirm"]!=="restore")throw Error("Confirme a restauração do cofre.");
        if(engine.busy())throw Error("Cancele ou aguarde as tarefas antes de restaurar.");
        const restoredBody=await rawBody(req,vault.MAX_STATE+28);
        if(engine.busy())throw Error("Uma tarefa iniciou durante a leitura. Aguarde e tente novamente.");
        store.restore(restoredBody,()=>{
          const file=path.join(vault.home,store.profileId==="owner"?"before-restore.enc":"before-restore-"+store.profileId+".enc");
          const fd=fs.openSync(file,fs.constants.O_WRONLY|fs.constants.O_CREAT|fs.constants.O_TRUNC|fs.constants.O_NOFOLLOW,0o600);
          try{fs.writeFileSync(fd,store.backup());}finally{fs.closeSync(fd);}
        });return reply(200,{restored:true,preRestoreBackup:true,integrationsDisabled:true});
      }
      if(req.method==="POST"&&url.pathname==="/api/forecast/scenario"){
        const b=await body(req);return reply(200,require("./forecast.cjs").project(store.read(),b.month,b.count,b.options||{}));
      }
      if(req.method==="POST"&&url.pathname==="/api/drive/purge"){
        const b=await body(req);if(!b.confirm||b.rev!==store.read().rev)throw Error("Confirme a revisão antes de remover as cópias.");
        if(store.read().drive.enabled||engine.busy())throw Error("Desative o Drive e conclua ou cancele as tarefas antes de remover cópias.");
        const result=store.update(v=>{
          const sources=new Set(Object.keys(v.files));
          const removed=v.state.arquivos.filter(f=>sources.has(f.finSource));
          v.state.arquivos=v.state.arquivos.filter(f=>!sources.has(f.finSource));v.files={};v.lastImport=null;
          v.jobs=v.jobs.map(j=>[2,3,4,5,6,7,11,12].includes(j.agent)?{...j,output:undefined}:j);v.reportArchive=[];v.chat=[];v.alerts=[];v.notifications=[];
          v.rev++;return {removed:removed.length,originalsPreserved:true};
        });return reply(200,result);
      }
      if(req.method==="POST"&&url.pathname==="/api/files/retry"){
        const b=await body(req);store.update(v=>{const f=v.files[b.id];if(!f||f.status!=="erro")throw Error("Arquivo sem falha pendente.");f.attempts=0;f.retryAt=0;});return reply(200,{retry:true});
      }
      if(req.method==="GET"&&url.pathname==="/api/state"){const v=store.read();return reply(200,{state:v.state,rev:v.rev});}
      if(req.method==="POST"&&url.pathname==="/api/state"){
        const b=await body(req);
        if(!b.confirm||!b.state||b.state.versao!==3||!Array.isArray(b.state.arquivos)||!Array.isArray(b.state.manuais)||!b.state.cartoes||!b.state.edicoes)throw Error("Estado inválido ou confirmação ausente.");
        store.update(v=>{if(b.rev!==v.rev)throw Error("Conflito de versão. Revise as duas cópias.");operations.changeState(v,b.state);});try{family.syncSources(authorization.userId);family.syncPersonal(authorization.userId);}catch(error){store.update(v=>{v.familySyncError=String(error.message).slice(0,300);});}return reply(200,{rev:store.read().rev});
      }
      if(req.method==="POST"&&url.pathname==="/api/learning/apply"){
        const b=await body(req);
        return reply(200,store.update(v=>operations.applyLearnedRule(v,b.id,!!b.confirm,b.rev)));
      }
      if(req.method==="POST"&&url.pathname==="/api/learning"){
        const b=await body(req);
        store.update(v=>{
          if(b.action==="settings"){const l=learning.init(v);if(["híbrido","diário","imediato"].includes(b.mode))l.mode=b.mode;if(typeof b.paused==="boolean")l.paused=b.paused;
            if(typeof b.sharing==="boolean")l.sharing=b.sharing;if(typeof b.autoCalibrate==="boolean")l.autoCalibrate=b.autoCalibrate;
            if(b.minimumSamples!==undefined){if(!Number.isInteger(b.minimumSamples)||b.minimumSamples<6||b.minimumSamples>60)throw Error("Amostra mínima entre 6 e 60.");l.minimumSamples=b.minimumSamples;}
            if(b.adjustmentLimit!==undefined){if(!Number.isSafeInteger(b.adjustmentLimit)||b.adjustmentLimit<0||b.adjustmentLimit>1000000)throw Error("Limite de ajuste inválido.");l.adjustmentLimit=b.adjustmentLimit;}
            if(b.sources)for(const source of learning.sources)if(typeof b.sources[source]==="boolean")l.sources[source]=b.sources[source];}
          else if(b.action==="record"){if(!b.confirm)throw Error("Confirme a memória.");learning.record(v,{source:"commands",agent:1,key:b.key,value:b.value,type:"preferências",explicit:true});}
          else if(b.action==="consolidate")learning.consolidate(v);
          else learning.change(v,b.id,b.action,b.value);
        });return reply(200,{learning:store.read().learning});
      }
      if(req.method === "POST" && url.pathname === "/api/reminders") {
        const b=await body(req);
        if(!b.confirm)throw Error("Confirme a alteração do lembrete.");
        store.update(v=>{
          if(b.action==="delete")v.reminders=(v.reminders||[]).filter(r=>r.id!==b.id);
          else require("./calendar.cjs").saveReminder(v,b);
        });
        return reply(200,{reminders:store.read().reminders});
      }
      if(req.method === "POST" && url.pathname === "/api/simulate") {
        const b=await body(req);
        if(!b.input || typeof b.input!=="object")throw Error("Informe os parâmetros da simulação.");
        return reply(200,require("./simulations.cjs").run(b.kind,b.input));
      }
      if(req.method==="POST"&&url.pathname==="/api/import-mapping"){
        const b=await body(req);if(!b.confirm)throw Error("Confirme o mapeamento.");
        const mapping=require("./import-mapping.cjs").validate(b);
        if(typeof b.sample!=="string"||b.sample.length>16000)throw Error("Informe uma amostra para validar o mapeamento.");
        const mapped=require("./import-mapping.cjs").apply({text:b.sample,nome:"amostra.csv"},mapping);
        const core=require("./core.cjs"),check=core.snapshot({...core.blank(),arquivos:[mapped]},core.monthIndex(new Date()));
        if(!check.items.length)throw Error("A amostra não produziu lançamentos válidos.");
        if(b.preview)return reply(200,{count:check.items.length,preview:check.items.slice(0,3).map(i=>({date:core.isoD(i.date),description:i.desc,cents:Math.round(i.val*100)}))});
        store.update(v=>{
          v.importMappings=(v.importMappings||[]).filter(m=>m.prefix!==mapping.prefix);v.importMappings.push(mapping);
          for(const f of Object.values(v.files))if(f.name?.startsWith(mapping.prefix)&&f.status==="erro"){f.attempts=0;f.retryAt=0;}
          learning.record(v,{source:"corrections",agent:2,key:"format:"+mapping.prefix,value:mapping,type:"procedimental",explicit:true});
        });return reply(200,{mapping});
      }
      if(req.method==="POST"&&url.pathname==="/api/notifications/claim"){
        return reply(200,store.update(v=>{
          const rows=(v.notifications||[]).filter(n=>!n.sent).slice(0,10);
          const p=v.state.journey?.characters||{capi:'Capi',capibella:'Capibella',selected:'both'},label=['capi','capibella'].filter(id=>p.selected==='both'||p.selected===id).map(id=>p[id]).join(' e ');rows.forEach(n=>{n.sent=true;});return {notifications:rows.map(n=>({...n,speakerLabel:label}))};
        }));
      }
      if(req.method==="POST"&&url.pathname==="/api/report-schedule"){
        const b=await body(req);if(!b.confirm)throw Error("Confirme a agenda.");
        return reply(200,store.update(v=>{
          if(b.action==="delete"){v.reportSchedules=(v.reportSchedules||[]).filter(r=>r.id!==b.id);return {ok:true};}
          return require("./report-schedule.cjs").save(v,b);
        }));
      }
      if(req.method==="GET"&&url.pathname==="/api/archive-report"){
        const report=(store.read().reportArchive||[]).find(r=>r.id===url.searchParams.get("id"));if(!report)throw Error("Relatório ausente.");
        res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Content-Disposition":'attachment; filename="relatorio.html"'});return res.end(report.html);
      }
      if(req.method==="GET"&&url.pathname==="/api/sharing"){
        const month=url.searchParams.has("month")?Number(url.searchParams.get("month")):undefined;
        if(month!==undefined&&(!Number.isInteger(month)||month<24000||month>25200))throw Error("Período inválido.");
        return reply(200,require("./sharing.cjs").view(store.read(),{month,personId:url.searchParams.get("personId")||undefined,expenseId:url.searchParams.get("expenseId")||undefined,status:url.searchParams.get("status")||undefined,includeFuture:url.searchParams.get("includeFuture")==="true"}));
      }
      if(req.method==="POST"&&url.pathname==="/api/sharing"){
        const b=await body(req);return reply(200,store.update(v=>require("./sharing.cjs").command(v,b)));
      }
      if(req.method==="GET"&&url.pathname==="/api/sharing/report"){
        const out=require("./sharing.cjs").report(store.read(),{month:url.searchParams.has("month")?Number(url.searchParams.get("month")):undefined,personId:url.searchParams.get("personId")||undefined,expenseId:url.searchParams.get("expenseId")||undefined,status:url.searchParams.get("status")||undefined,includeFuture:url.searchParams.get("includeFuture")==="true",format:url.searchParams.get("format")||"html"});res.writeHead(200,{"Content-Type":out.type,"Content-Disposition":'attachment; filename="compartilhamentos.'+(url.searchParams.get("format")||"html")+'"'});return res.end(out.bytes);
      }
      if(req.method==="POST"&&url.pathname==="/api/domain"){
        const b=await body(req);return reply(200,store.update(v=>require("./domains.cjs").update(v,b)));
      }
      if(req.method==="POST"&&url.pathname==="/api/savings/outcome"){
        const b=await body(req);return reply(200,store.update(v=>require("./insights.cjs").saveOutcome(v,b)));
      }
      if(req.method==="POST"&&url.pathname==="/api/market"){
        const b=await body(req);if(!b.confirm)throw Error("Confirme a alteração.");
        return reply(200,store.update(v=>{
          if(b.action==="delete"){v.priceWatches=(v.priceWatches||[]).filter(w=>w.id!==b.id);v.alerts=v.alerts.filter(a=>a.id!=="price:"+b.id);v.notifications=(v.notifications||[]).filter(n=>n.alertId!=="price:"+b.id);return {ok:true};}
          if(b.action==="offer")return require("./market.cjs").manualOffer(v,b);
          if(b.action==="preferences")return require("./market.cjs").preferences(v,b);
          return require("./market.cjs").watch(v,b);
        }));
      }
      if(req.method==="POST"&&url.pathname==="/api/feedback"){
        const b=await body(req);
        if(typeof b.reference!=="string"||b.reference.length>120||typeof b.approved!=="boolean")throw Error("Feedback inválido.");
        store.update(v=>learning.record(v,{source:b.approved?"approved":"rejected",agent:Number.isInteger(b.agent)&&b.agent>=1&&b.agent<=12?b.agent:1,reference:b.reference,key:"feedback:"+b.reference,value:{approved:b.approved,context:String(b.context||"").slice(0,300)},type:"episódica"}));
        return reply(200,{ok:true});
      }
      if(req.method==="POST"&&url.pathname==="/api/chat/clear"){
        const b=await body(req);if(!b.confirm)throw Error("Confirme a exclusão do histórico.");
        store.update(v=>{
          const references=new Set(v.chat.map(c=>c.id)),l=learning.init(v);
          const removed=l.events.filter(e=>e.source==="commands"&&references.has(e.reference));
          const ids=new Set(removed.map(e=>e.id)),consumed=new Set(l.events.slice(0,l.cursor).map(e=>e.id));
          l.events=l.events.filter(e=>!ids.has(e.id));
          l.cursor=l.events.filter(e=>consumed.has(e.id)).length;
          l.knowledge=l.knowledge.filter(k=>!k.evidence.some(id=>ids.has(id)));
          l.blocked.push(...removed.map(e=>e.key));v.chat=[];
        });return reply(200,{ok:true});
      }
      if(req.method==="POST"&&url.pathname==="/api/ai/config"){
        const b=await body(req);store.update(v=>require("./ai.cjs").configure(v,b));return reply(200,require("./ai.cjs").publicConfig(store.read()));
      }
      if(req.method==="POST"&&url.pathname==="/api/assistant-preference"){
        const b=await body(req);const result=store.update(v=>require("./coordinator.cjs").confirmPreference(v,b.text,b.confirm));return reply(200,result);
      }
      if(req.method==="POST"&&url.pathname==="/api/assistant"){
        const b=await body(req);
        if(!Number.isInteger(b.month)||b.month<22800||b.month>26400)throw Error("Mês inválido.");
        if(b.familyId){const scoped=family.analysis(authorization.userId,b.familyId,b.month),context=b.context?.familyId===b.familyId?b.context:undefined;let agents=null,externalError=null;if(b.useAI){try{agents=await require('./ai.cjs').route(store,b.text);}catch(error){externalError=error.message;}}const result=require('./coordinator.cjs').answer(scoped,b.text,b.month,false,agents,context);result.familyId=b.familyId;result.source='Dados autorizados do grupo';result.actionProposal=null;if(b.remember)store.update(v=>{operations.init(v);v.chat.push(result);v.chat=v.chat.slice(-50);});return reply(200,{...result,aiUsed:!!agents,externalError});}
        let agents=null,externalError=null;
        if(b.useAI){try{agents=await require("./ai.cjs").route(store,b.text);}catch(error){externalError=error.message;}}
        const result=store.update(v=>{operations.init(v);return require("./coordinator.cjs").answer(v,b.text,b.month,!!b.remember,agents,b.context);});
        return reply(200,{...result,aiUsed:!!agents,externalError});
      }
      if(req.method==="POST"&&url.pathname==="/api/cancel"){const b=await body(req);engine.cancel(b.id);return reply(200,{ok:true});}
      if(req.method==="POST"&&url.pathname==="/api/settings"){
        const b=await body(req);
        store.update(v=>{
          if(b.concurrency!==undefined){if(![1,2].includes(b.concurrency))throw Error("Limite permitido de 1 ou 2 tarefas.");v.settings.concurrency=b.concurrency;}
          if(typeof b.economic==="boolean")v.settings.economic=b.economic;
          if(b.driveMinutes!==undefined){if(!Number.isInteger(b.driveMinutes)||b.driveMinutes<15||b.driveMinutes>1440)throw Error("Intervalo entre 15 e 1440 minutos.");v.settings.driveMinutes=b.driveMinutes;}
          if(b.agent!==undefined){const a=v.agents.find(a=>a.id===b.agent);if(!a||a.id===10||a.id===2)throw Error("Configure a importação pelo intervalo do Drive. A pesquisa de preços exige um produto.");if(!Number.isInteger(b.minutes)||b.minutes<0||(b.minutes>0&&b.minutes<15))throw Error("Intervalo mínimo de 15 minutos.");a.minutes=b.minutes;}
        });return reply(200,{ok:true});
      }
      if(req.method==="POST"&&url.pathname==="/api/custom"){
        const b=await body(req);
        if(b.action==="preview")return reply(200,operations.previewCustom(store.read(),b.manifest));
        store.update(v=>{
          const old=v.custom.find(c=>c.id===b.id);
          if(b.action==="delete"){v.custom=v.custom.filter(c=>c.id!==b.id);return;}
          if(b.action==="pause"){if(!old)throw Error("Agente ausente.");old.paused=!!b.paused;return;}
          if(!b.confirm)throw Error("Confirme o manifesto após o teste.");
          const manifest=operations.customManifest(b.manifest);
          if(old)Object.assign(old,manifest);else {if(v.custom.length>=30)throw Error("Limite de agentes personalizados atingido.");v.custom.push({...manifest,id:require("node:crypto").randomUUID(),paused:false,last:null});}
        });return reply(200,{custom:store.read().custom});
      }
      if(req.method==="POST"&&url.pathname==="/api/custom/run"){
        const b=await body(req),c=store.read().custom.find(c=>c.id===b.id);
        if(!c||c.paused)throw Error("Agente ausente ou pausado.");
        return reply(202,{id:engine.enqueue(c.task,b.month,c.id)});
      }
      if(req.method==="POST"&&url.pathname==="/api/forecast"){
        const b=await body(req);return reply(200,store.update(v=>b.action==="freeze"?operations.freeze(v,b.month):operations.observe(v,b.id,b.actual,b.complete)));
      }
      if(req.method==="POST"&&url.pathname==="/api/files/review"){
        const b=await body(req);if(!b.confirm)throw Error("Confirme a revisão.");
        store.update(v=>{
          const f=v.files[b.id];if(!f||f.status!=="revisão")throw Error("Revisão ausente.");
          if(b.accept){const previous=v.state.arquivos.find(a=>a.nome===f.previousName);f.correctionsToReview=previous?require("./import-mapping.cjs").preserve(v,previous,f.candidate):[];v.state.arquivos=v.state.arquivos.filter(a=>a.nome!==f.previousName);v.state.arquivos.push(f.candidate);v.rev++;f.status="processado";}else f.status="rejeitado";
          delete f.candidate;
        });return reply(200,{ok:true});
      }
      if(req.method==="POST"&&url.pathname==="/api/run"){const b=await body(req);return reply(202,{id:engine.enqueue(b.agent,b.month,undefined,b.product)});}
      if(req.method==="POST"&&url.pathname==="/api/pause"){const b=await body(req);store.update(v=>{const a=v.agents.find(a=>a.id===b.agent);if(!a)throw Error("Agente inválido.");a.paused=!!b.paused;});return reply(200,{ok:true});}
      if(req.method==="POST"&&url.pathname==="/api/drive"){const b=await body(req);if(!b.confirm)throw Error("Confirme a alteração.");store.update(v=>{v.drive.enabled=!!b.enabled;});return reply(200,{ok:true});}
      if(req.method==="GET"&&url.pathname==="/api/analysis-report"){
        const out=require("./reports.cjs").analysisReport(store.read(),Number(url.searchParams.get("agent")),Number(url.searchParams.get("month")),url.searchParams.get("format")||"html");res.writeHead(200,{"Content-Type":out.type,"Content-Disposition":'attachment; filename="analise.'+(url.searchParams.get("format")||"html")+'"'});return res.end(out.bytes);
      }
      if(req.method==="GET"&&url.pathname==="/api/report"){
        const month=Number(url.searchParams.get("month")),format=url.searchParams.get("format");
        if(!Number.isInteger(month)||month<22800||month>26400)throw Error("Período inválido.");
        if(!["html","csv","xlsx"].includes(format)||!["month","year","week","custom"].includes(url.searchParams.get("period")||"month"))throw Error("Formato ou período inválido.");
        store.update(v=>learning.record(v,{id:"report:"+require("node:crypto").randomUUID(),source:"commands",agent:11,key:"report:preferences",value:{format,period:url.searchParams.get("period")||"month"},explicit:true,type:"preferências"}));
        const out=require("./reports.cjs").report(store.read(),month,format,url.searchParams.get("period")||"month",url.searchParams.get("start"),{end:url.searchParams.get("end"),category:url.searchParams.get("category"),person:url.searchParams.get("person")});res.writeHead(200,{"Content-Type":out.type,"Content-Disposition":'attachment; filename="relatorio.'+format+'"'});return res.end(out.bytes);
      }
      if(req.method==="GET"&&url.pathname==="/api/backup"){res.writeHead(200,{"Content-Type":"application/octet-stream","Content-Disposition":'attachment; filename="finan-backup.enc"'});return res.end(store.backup());}
      return reply(404,{error:"Operação indisponível."});
    }
    if(req.method!=="GET")return reply(405,{error:"Método inválido."});
    const assets={"/": "index.html","/index.html":"index.html","/sw.js":"sw.js","/app/manifest.webmanifest":"app/manifest.webmanifest","/app/icon.svg":"app/icon.svg","/app/icon-192.png":"app/icon-192.png","/app/icon-512.png":"app/icon-512.png","/app/capi.png":"app/capi.png","/app/capi-avatar.png":"app/capi-avatar.png"};
    const characterAssets=require('../src/characters.js');for(const id of characterAssets.ids){const asset=characterAssets.sprite(id);assets['/'+asset]=asset;}const characterManifest=require("../assets/characters/manifest.json");for(const c of Object.values(characterManifest))for(const asset of Object.values(c.sprites))assets["/"+asset]=asset;for(const asset of ["assets/scenarios/grove.svg","assets/effects/spark.svg"])assets["/"+asset]=asset;
    for(const id of ['couple','capi','capibella','family'])for(const size of ['32','180','192','512','maskable-512']){const asset='app/icons/'+id+'-'+size+'.png';assets['/'+asset]=asset;}
    const file=assets[url.pathname];
    if(!file)return reply(404,{error:"Arquivo indisponível."});
    let data=fs.readFileSync(path.join(root,file));
    if(file==="index.html")data=Buffer.from(data.toString().replace("<body>","<body><script>window.FINAN_SERVER=true;</script>"));
    res.writeHead(200,{"Content-Type":file.endsWith(".html")?"text/html; charset=utf-8":file.endsWith(".png")?"image/png":file.endsWith(".svg")?"image/svg+xml":file.endsWith(".webmanifest")?"application/manifest+json":"application/javascript"});
    res.end(data);
  }catch(error){reply(400,{error:error.message});}
});
server.requestTimeout=30000;server.headersTimeout=10000;server.maxRequestsPerSocket=200;
server.listen(port,"127.0.0.1",()=>{releaseMaintenance();console.log("Capilux disponível em "+origin);});
const lastLearningDay=new Map();
const poll=setInterval(()=>{for(const userId of profiles.ids()){
 const {store,engine}=runtimeFor(userId);engine.tick();const day=require("./calendar.cjs").dateToday();
 if(day!==lastLearningDay.get(userId)&&!store.read().jobs.some(j=>j.status==="executando")&&!require("./resources.cjs").policy(store.read().settings,require("./resources.cjs").snapshot()).learningDeferred){store.update(v=>learning.consolidate(v));lastLearningDay.set(userId,day);}
 const v=store.read();const pl=require("./pluggy.cjs");if(!v.drive.enabled&&pl.configured(store)&&pl.due(v)&&!v.agents[1].paused&&!v.jobs.some(j=>j.agent===2&&["fila","executando"].includes(j.status))){try{engine.enqueue(2);}catch(error){store.update(current=>{current.schedulerError=error.message;});}}
 if(v.drive.enabled&&Date.now()>v.drive.nextRetry&&Date.now()-Date.parse(v.drive.lastRead||"1970-01-01")>v.settings.driveMinutes*60000&&!v.agents[1].paused){try{engine.enqueue(2);}catch(error){store.update(current=>{current.schedulerError=error.message;});}}
}},60000);
function stop(){clearInterval(poll);server.close(()=>{for(const rt of runtimes.values())rt.store.close();identityStore.close();familyStore.close();process.exit(0);});}
process.on("SIGTERM",stop);process.on("SIGINT",stop);
