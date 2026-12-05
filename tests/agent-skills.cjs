const test=require('node:test'),assert=require('node:assert/strict'),S=require('../src/agent-skills.js');
const M=2026*12+10;// novembro de 2026
const it=(m,desc,val,extra={})=>({m,mEnd:m,val,tipo:'Saída',desc,cat:extra.cat||'LAZER',N:1,ign:false,...extra});
const merchant=d=>d.toUpperCase().replace(/\s+\d.*$/,'').trim();
test('Aumento de assinatura: cobrança fixa que subiu aparece com impacto anual; gasto variável não',()=>{
 const items=[it(M-3,'NETFLIX',39.9),it(M-2,'NETFLIX',39.9),it(M-1,'NETFLIX',39.9),it(M,'NETFLIX',44.9),
  it(M-3,'MERCADO',300),it(M-2,'MERCADO',520),it(M-1,'MERCADO',410),it(M,'MERCADO',700),
  it(M-3,'SPOTIFY',21.9),it(M-2,'SPOTIFY',21.9),it(M-1,'SPOTIFY',21.9),it(M,'SPOTIFY',21.9)];
 const out=S.priceHikes(items,M,merchant);
 assert.equal(out.length,1);assert.deepEqual([out[0].merchant,out[0].previousCents,out[0].currentCents,out[0].annualImpactCents],['NETFLIX',3990,4490,6000]);
 assert.equal(out[0].percent,12.5);
});
test('Ritmo do mês: projeta o fim do mês e compara com a média dos 3 meses anteriores',()=>{
 const items=[it(M-3,'A',1500),it(M-2,'A',1500),it(M-1,'A',1500),it(M,'A',1000),it(M,'PARCELA',999,{N:6})];
 const out=S.spendingPace(items,M,new Date(2026,10,10));
 assert.equal(out.daysInMonth,30);assert.equal(out.spentCents,100000);assert.equal(out.averageCents,150000);
 assert.equal(out.projectedCents,200000,'gasto + resto do mês na média diária');assert.equal(out.status,'acima');assert.equal(out.expectedSoFarCents,50000);
 assert.equal(S.spendingPace([it(M,'A',10)],M,new Date(2026,10,10)).status,'sem-historico');
 assert.equal(S.spendingPace(items,M-1,new Date(2026,10,10)).day,31,'mês passado conta inteiro');
});
test('Posso comprar: considera sobra média e parcelas que continuam; recusa preço inválido',()=>{
 const renda=m=>({m,mEnd:m,val:5000,tipo:'Entrada',desc:'Salário',cat:'RECEITAS FIXAS',N:1,ign:false});
 const items=[renda(M-3),renda(M-2),renda(M-1),it(M-3,'Aluguel',3000),it(M-2,'Aluguel',3000),it(M-1,'Aluguel',3000),{...it(M-1,'TV',200,{N:10}),mEnd:M+5}];
 const cabe=S.affordability(items,M,{priceCents:120000,installments:12});
 assert.equal(cabe.installmentCents,10000);assert.equal(cabe.averageFreeCents,193333);assert.equal(cabe.verdict,'cabe');assert.equal(cabe.committedNextMonthCents,20000);
 assert.equal(S.affordability(items,M,{priceCents:600000,installments:3}).verdict,'nao-cabe');
 assert.equal(S.affordability(items,M,{priceCents:180000,installments:1}).verdict,'aperta');
 assert.equal(S.affordability([it(M-1,'X',10)],M,{priceCents:100}).verdict,'sem-renda');
 assert.throws(()=>S.affordability(items,M,{priceCents:0}),/preço/);
});
test('Estornos conciliados listam o resultado da conciliação',()=>{
 assert.deepEqual(S.refunds([it(M,'Loja',50,{id:'a',est:'total'}),it(M,'Outra',10,{id:'b'})]),[{id:'a',description:'Loja',cents:5000,status:'total',month:M}]);
});
