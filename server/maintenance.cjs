// O_EXCL (wx) is atomic on the private Termux filesystem; hard links are not required.
const fs=require('node:fs'),path=require('node:path'),c=require('node:crypto'),vault=require('./store.cjs');
const file=path.join(vault.home,'maintenance.lock'),serverFile=path.join(vault.home,'server-active.lock');
function birth(pid){try{return fs.readFileSync('/proc/'+pid+'/stat','utf8').split(')').slice(1).join(')').trim().split(/\s+/)[19]||null;}catch{return null;}}
function syncDir(){const fd=fs.openSync(vault.home,'r');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}}
function read(lock){const stat=fs.lstatSync(lock);if(!stat.isFile())throw Error('Trava inválida. Preserve o cofre e confira o arquivo de manutenção.');let row;try{row=JSON.parse(fs.readFileSync(lock,'utf8'));}catch{throw Error('Trava incompleta ou inválida. Preserve o cofre; a liberação automática foi bloqueada.');}if(!Number.isInteger(row?.pid)||row.pid<1||typeof row.token!=='string'||!row.token)throw Error('PID ou token de manutenção inválido.');return row;}
function assertDead(row){try{process.kill(row.pid,0);}catch(e){if(e.code==='ESRCH')return;throw e;}const current=birth(row.pid);if(!row.birth||!current||current===row.birth)throw Error('O processo de manutenção ainda está ativo. Encerre o servidor Finan-as antes da restauração.');}
function acquire(mode,lock=file){const token=c.randomBytes(24).toString('hex');let fd;
 try{fd=fs.openSync(lock,'wx',0o600);}catch(e){if(e.code==='EEXIST')throw Error('Há inicialização ou manutenção em andamento. Encerre o servidor; se foi interrompida, use global-backup.cjs unlock --confirm.');throw e;}
 // A partial record must continue to block other processes after any write/fsync failure.
 try{fs.writeFileSync(fd,JSON.stringify({pid:process.pid,birth:birth(process.pid),mode,token,created:Date.now()}));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}syncDir();
 let released=false;return ()=>{if(released)return;try{const row=read(lock);if(row.token!==token)return;fs.unlinkSync(lock);syncDir();released=true;}catch(e){if(e.code!=='ENOENT')throw e;released=true;}};
}
function assertServerStopped({recover=false}={}){try{const row=read(serverFile);if(recover){assertDead(row);return;}}catch(e){if(e.code==='ENOENT')return;throw e;}throw Error('Encerre o servidor Finan-as antes da restauração; se foi interrompido, use global-backup.cjs unlock --confirm.');}
function unlock(){
 // Serialize recoveries so two unlockers cannot remove a newly acquired lock.
 const guard=path.join(vault.home,'maintenance-unlock.lock');let fd;
 try{fd=fs.openSync(guard,'wx',0o600);}catch(e){if(e.code==='EEXIST')throw Error('Recuperação de trava em andamento ou interrompida. Preserve o cofre e confira maintenance-unlock.lock.');throw e;}
 try{fs.writeFileSync(fd,JSON.stringify({pid:process.pid,birth:birth(process.pid),token:c.randomBytes(24).toString('hex')}));fs.fsyncSync(fd);
  // Check both before changing either. Invalid/partial records always fail closed.
  const abandoned=new Set();
  for(const lock of [file,serverFile]){try{assertDead(read(lock));abandoned.add(lock);}catch(e){if(e.code!=='ENOENT')throw e;}}
  if(abandoned.has(file))fs.unlinkSync(file);
  const release=acquire('unlock');try{try{assertDead(read(serverFile));fs.unlinkSync(serverFile);syncDir();}catch(e){if(e.code!=='ENOENT')throw e;}}finally{release();}
  return {unlocked:true};
 }finally{fs.closeSync(fd);fs.unlinkSync(guard);syncDir();}
}
module.exports={acquire,unlock,assertServerStopped,acquireServer:()=>acquire('server',serverFile)};
