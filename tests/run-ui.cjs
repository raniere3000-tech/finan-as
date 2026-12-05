// Separado da suíte Termux: requer Chromium/Playwright no ambiente de desenvolvimento.
const {spawnSync}=require('node:child_process'),path=require('node:path');
const files=['server-ui.cjs','completion-ui.cjs','sharing-ui.cjs','remote-ui.cjs','profiles-ui.cjs','family-ui.cjs','journey-ui.cjs','world-ui.cjs','capilux-ui.cjs','tutorial-ui.cjs','share-link-ui.cjs','home-ui.cjs','chat-ui.cjs','ui-crawl.cjs','capilux-pwa.cjs','visual.cjs','contrast.cjs','smoke.js'];
for(const file of files){console.log('\nValidando interface: '+file);const result=spawnSync(process.execPath,[path.join(__dirname,file)],{cwd:path.join(__dirname,'..'),stdio:'inherit'});if(result.status!==0)process.exit(result.status??1);}
console.log('\nTodas as 13 rotinas de interface foram aprovadas.');
