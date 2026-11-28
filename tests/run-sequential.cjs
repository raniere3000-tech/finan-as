const {spawnSync}=require('node:child_process'),path=require('node:path');
if(spawnSync('openssl',['version'],{stdio:'inherit'}).status!==0){console.error('OpenSSL CLI é necessário. No Termux: pkg install openssl-tool.');process.exit(1);}
const files=require('../package.json').scripts['test:server'].replace(/^node --test /,'').split(' '),result=spawnSync(process.execPath,['--test','--test-concurrency=1',...files],{cwd:path.join(__dirname,'..'),stdio:'inherit'});process.exit(result.status??1);
