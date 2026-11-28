const fs=require("node:fs");
const path=require("node:path");
const {spawn}=require("node:child_process");
const vault=require("./store.cjs");
const script=path.join(__dirname,"http.cjs");
const pidFile=path.join(vault.home,"server.pid");
function pid(){
  try{
    const number=Number(fs.readFileSync(pidFile,"utf8"));
    if(!Number.isInteger(number)||number<1)return null;
    process.kill(number,0);
    const cmd=fs.readFileSync("/proc/"+number+"/cmdline","utf8").split("\0");
    if(!cmd.filter(Boolean).length)return null;
    if(!cmd.includes(script))throw Error("O PID salvo pertence a outro processo.");
    return number;
  }catch(error){
    if(["ENOENT","ESRCH"].includes(error.code))return null;
    throw error;
  }
}
async function main(){
  const command=process.argv[2]||"status";
  if(command==="status"){console.log(pid()?"Servidor em execução.":"Servidor parado.");return;}
  if(command==="start"){
    vault.setup();
    if(pid()){console.log("Servidor já está em execução.");return;}
    const lock=fs.openSync(pidFile+".lock","wx",0o600);
    try{
      if(pid())throw Error("Servidor já está em execução.");
      const log=fs.openSync(path.join(vault.home,"server.log"),"a",0o600);
      let child;
      try{child=spawn(process.execPath,[script],{detached:true,stdio:["ignore",log,log],env:process.env});}
      finally{fs.closeSync(log);}
      await new Promise((resolve,reject)=>{child.once("spawn",resolve);child.once("error",reject);});
      fs.writeFileSync(pidFile,String(child.pid),{mode:0o600});
      child.unref();
      await new Promise(resolve=>setTimeout(resolve,700));
      if(!pid())throw Error("Servidor não iniciou. Confira server.log no diretório privado.");
      console.log("Servidor iniciado em loopback.");
    }finally{fs.closeSync(lock);fs.unlinkSync(pidFile+".lock");}
    return;
  }
  if(command==="stop"){
    const number=pid();
    if(number){
      process.kill(number,"SIGTERM");
      for(let attempt=0;attempt<50&&pid();attempt++)await new Promise(resolve=>setTimeout(resolve,100));
      if(pid())throw Error("Servidor ainda está encerrando. Verifique o estado novamente.");
    }
    fs.rmSync(pidFile,{force:true});console.log("Servidor parado.");return;
  }
  if(!["backup","restore"].includes(command))throw Error("Use start, stop, status, backup ou restore.");
  const target=process.argv[3];
  if(!target)throw Error("Informe o caminho do backup criptografado.");
  if(command==="restore"&&pid())throw Error("Encerre o servidor antes de restaurar.");
  if(command==="restore"&&process.argv[4]!=="--confirm")throw Error("Use --confirm após conferir o backup e sua chave.");
  vault.setup();const release=require("./maintenance.cjs").acquire("profile-"+command);
  try{
    if(command==="restore")require("./global-backup.cjs").assertStopped();
    const store=vault.openStore(require("./engine.cjs").initial);
    try{if(command==="backup")fs.writeFileSync(target,store.backup(),{flag:"wx",mode:0o600});else store.restore(fs.readFileSync(target));}
    finally{store.close();}
  }finally{release();}
  console.log(command==="backup"?"Backup criptografado salvo. Guarde a chave separadamente.":"Backup restaurado.");
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
