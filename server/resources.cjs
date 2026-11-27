const fs=require("node:fs");
const os=require("node:os");
function snapshot(){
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
  return {availableMemory:available,pressure:available<256*1024*1024,rendering,processRead,temperature:null};
}
function policy(settings,resources){
  const economic=settings.economic||resources.rendering||resources.pressure;
  return {concurrency:economic?1:Math.min(2,settings.concurrency),deferHeavy:resources.pressure,learningDeferred:economic&&(resources.rendering||resources.pressure)};
}
module.exports={snapshot,policy};
