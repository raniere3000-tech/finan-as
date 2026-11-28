async function waitUntil(check,{timeout=20000,interval=25,detail=()=>''}={}){const until=Date.now()+timeout;while(Date.now()<until){if(await check())return;await new Promise(r=>setTimeout(r,interval));}throw Error('Condição não concluída em '+timeout+' ms. '+detail());}
module.exports={waitUntil};
