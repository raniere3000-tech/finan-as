const test=require("node:test");
const assert=require("node:assert/strict");
const {validateAllocations,expandAllocations}=require("../src/allocations.js");
const core=require("../server/core.cjs");
test("Divisão conserva centavos e horizonte de parcelas",()=>{
 const state=core.blank();
 state.manuais=[{id:"purchase",date:"2026-10-01",desc:"Compra fictícia",val:100,tipo:"Saída",cat:"OUTROS",parc:3}];
 state.edicoes.purchase={allocations:[{cat:"ALIMENTAÇÃO",sub:"",cents:6000},{cat:"OUTROS",sub:"",cents:4000}]};
 const out=core.snapshot(state,24321);
 assert.equal(out.rawItems.length,1);assert.equal(out.items.length,2);
 assert.equal(out.items.reduce((sum,i)=>sum+Math.round(i.val*100),0),10000);
 assert(out.items.every(i=>i.mEnd-i.m===2));
 assert.equal(out.limits["c:ALIMENTAÇÃO"],60);
});
test("Estorno parcial respeita soma e distribuição proporcional",()=>{
 const purchase={id:"p",val:1,cat:"OUTROS",est:"parcial"};
 const credit={id:"c",val:-0.01,est:"parcial",estPar:purchase};
 const parts=[{cat:"A",cents:33},{cat:"B",cents:67}];
 const items=expandAllocations([purchase,credit],{p:{allocations:parts}});
 assert.equal(items.reduce((sum,i)=>sum+Math.round(i.val*100),0),99);
 assert.equal(items.filter(i=>i.val<0).reduce((sum,i)=>sum+Math.round(i.val*100),0),-1);
 assert.throws(()=>validateAllocations(parts,101),/soma/);
});
test("Mudança no valor preserva total e encaminha divisão inválida à revisão",()=>{
 const items=expandAllocations([{id:"p",val:2}],{p:{allocations:[{cat:"A",cents:50},{cat:"B",cents:50}]}});
 assert.equal(items.length,1);assert.equal(items[0].val,2);assert(items[0].allocationError);
});
test("Regra aprovada exige prévia e classifica uma nova compra pelo núcleo existente",()=>{
 const {initial}=require("../server/engine.cjs"),ops=require("../server/operations.cjs"),learning=require("../server/learning.cjs"),v=initial();
 ops.init(v);
 const target=require("../data/defaults.json").cfg.subs[0][0];
 learning.record(v,{id:"confirmed",source:"corrections",agent:3,key:"category:loja ficticia",value:{target},explicit:true,type:"procedimental"});
 const id=v.learning.knowledge[0].id;
 const preview=ops.applyLearnedRule(v,id,false);
 assert.equal(v.state.regras.length,0);
 assert.throws(()=>ops.applyLearnedRule(v,id,true,preview.rev+1),/mudaram/);
 ops.applyLearnedRule(v,id,true,preview.rev);
 v.state.arquivos=[{nome:"Nubank_2026-10-18.csv",text:"date,title,amount\n2026-10-01,LOJA FICTICIA,20",colMode:false}];
 assert.equal(core.snapshot(v.state,24321).items[0].sub,target);
});
