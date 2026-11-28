const {setTimeout:delay}=require('node:timers/promises');
const transientCodes=new Set(['ENOTFOUND','EAI_AGAIN','ETIMEDOUT','ECONNRESET','ECONNREFUSED','EHOSTUNREACH','ENETUNREACH','UND_ERR_CONNECT_TIMEOUT','UND_ERR_SOCKET']);
function cause(error){const rows=[];for(let e=error;e&&rows.length<5;e=e.cause)rows.push({name:String(e.name||'Error'),code:e.code||null,message:String(e.message||'Falha desconhecida').slice(0,500)});return rows;}
function temporary(error){return !error.security&&(error.retryable===true||cause(error).some(e=>transientCodes.has(e.code)||['TimeoutError','AbortError'].includes(e.name)));}
async function validate(check,{signal,attempts=24,sleep=(ms,signal)=>delay(ms,undefined,{signal}),record=()=>{}}={}){
 if(!Number.isInteger(attempts)||attempts<1||attempts>24)throw Error('Use de 1 a 24 tentativas.');
 for(let attempt=1;attempt<=attempts;attempt++){
  signal?.throwIfAborted();
  try{await check();await record({attempt,status:'validado',at:new Date().toISOString()});return {attempts:attempt};}
  catch(error){if(signal?.aborted)throw error;const retry=temporary(error)&&attempt<attempts,waitMs=retry?Math.min(5000,1000*2**(attempt-1)):0;await record({attempt,status:retry?'aguardando':'falha',at:new Date().toISOString(),causes:cause(error),waitMs});if(!retry)throw error;await sleep(waitMs,signal);}
 }
}
function response(r){if(r.status>=500){const error=Error('Gateway ou servidor indisponível (HTTP '+r.status+').');error.retryable=true;throw error;}return r;}
module.exports={validate,cause,temporary,response};
