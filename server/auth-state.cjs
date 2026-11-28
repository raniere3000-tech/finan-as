// Épocas e revogações independentes impedem que uma gravação antiga reative sessões.
const fs=require('node:fs'),path=require('node:path'),c=require('node:crypto'),{readPrivate,writePrivate}=require('./session.cjs');
function create(home){const file=path.join(home,'authorization-generation.json'),dir=path.join(home,'user-generations'),revocationDir=path.join(home,'device-revocations');let created=false;let row=readPrivate(file,null);if(!row){const initial={generation:c.randomBytes(32).toString('hex')};try{fs.writeFileSync(file,JSON.stringify(initial),{mode:0o600,flag:'wx'});created=true;}catch(e){if(e.code!=='EEXIST')throw e;}}fs.mkdirSync(dir,{recursive:true,mode:0o700});fs.mkdirSync(revocationDir,{recursive:true,mode:0o700});
 const generation=()=>{const d=readPrivate(file,null);if(!/^[a-f0-9]{64}$/.test(d?.generation||''))throw Error('Estado de autorização inválido.');return d.generation;};
 const userFile=id=>{if(!/^(owner|u_[a-f0-9]{32})$/.test(id))throw Error('Identidade de autorização inválida.');return path.join(dir,id+'.json');};
 const userGeneration=id=>{const d=readPrivate(userFile(id),null);if(!d)return 'initial';if(!/^[a-f0-9]{64}$/.test(d.generation||''))throw Error('Autorização de usuário inválida.');return d.generation;};
 const rotateGlobal=()=>{const value=c.randomBytes(32).toString('hex');writePrivate(file,{generation:value});return value;};
 const rotateUser=id=>{const value=c.randomBytes(32).toString('hex');writePrivate(userFile(id),{generation:value});return value;};
 function revoke(id){if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(id))throw Error('Dispositivo inválido.');writePrivate(path.join(revocationDir,id+'.json'),{revoked:true,at:Date.now()});}
 function isRevoked(id){if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(id))return true;try{fs.lstatSync(path.join(revocationDir,id+'.json'));return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}}
 return {created,generation,userGeneration,rotateGlobal,rotateUser,revoke,isRevoked};}
module.exports={create};
