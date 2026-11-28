(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.FinanCharacters=api;})(globalThis,function(){
 const ids=['capi','capibella'];
 function sprite(id,expression='corpo_inteiro',style='revised'){if(!['original','revised'].includes(style))throw Error('Recorte desconhecido.');if(!ids.includes(id))throw Error('Personagem desconhecido.');if(!/^[a-z_]+$/.test(expression))throw Error('Expressão inválida.');return 'assets/characters/'+id+'/'+expression+(expression==='corpo_inteiro'&&style==='revised'?'-revisado':'')+'.png';}
 return {ids,sprite};
});
