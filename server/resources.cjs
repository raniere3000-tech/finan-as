const fs=require("node:fs");
const os=require("node:os");
let lastCpu=process.cpuUsage(),lastTime=process.hrtime.bigint();
function snapshot(){
  const currentCpu=process.cpuUsage(),currentTime=process.hrtime.bigint();
  const sampleMs=Number(currentTime-lastTime)/1e6;
  const cpuPercent=sampleMs>0?((currentCpu.user-lastCpu.user)+(currentCpu.system-lastCpu.system))/1000/sampleMs*100:null;
  lastCpu=currentCpu;lastTime=currentTime;
  let rendering=false,processRead=false;
  try{
    const ids=fs.readdirSync("/proc").filter(name=>/^\d+$/.test(name));
    for(const id of ids){
      try{
        const name=fs.readFileSync("/proc/"+id+"/comm","utf8").trim();
        processRead=true;
        if(["ffmpeg","blender"].includes(name)){rendering=true;break;}
      }catch{}
    }
  }catch{}
  const available=os.freemem();
  return {cpuPercent,sampleMs,availableMemory:available,pressure:available<256*1024*1024,rendering,processRead,temperature:null};
}
function policy(settings,resources){
  const economic=settings.economic||resources.rendering||resources.pressure;
  return {concurrency:economic?1:Math.min(2,settings.concurrency),deferHeavy:resources.pressure,learningDeferred:economic&&(resources.rendering||resources.pressure)};
}
module.exports={snapshot,policy};
