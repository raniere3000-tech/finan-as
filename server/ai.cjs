const allowed=[1,3,4,5,6,7,8,9,11,12];
const vocabulary=new Set("receitas despesas saldo gastos orçamento limite parcelas empréstimo dívida renda família casa viagem reserva meta objetivo patrimônio investimento rendimento inflação imposto juros poupar economizar assinatura duplicidade estorno tarifa multa previsão futuro calendário vencimento lembrete comparação relatório resumo semanal mensal anual categoria compra cartão saúde educação alimentação transporte lazer risco liquidez sazonalidade".split(" "));
function publicConfig(v){const a=v.ai||{};return {enabled:!!a.enabled,provider:a.provider||"openai",model:a.model||"",dailyLimit:a.dailyLimit||10,configured:!!a.key,usage:a.usage||{day:null,count:0}};}
function configure(v,b){
 if(!b.confirm)throw Error("Confirme a configuração da IA.");
 v.ai||={enabled:false,generation:0};
 if(b.erase){v.ai={enabled:false,generation:(v.ai.generation||0)+1};return;}
 if(!["openai","gemini"].includes(b.provider)||!/^[a-zA-Z0-9._:-]{1,100}$/.test(b.model||""))throw Error("Informe provedor e modelo válidos.");
 if(!Number.isInteger(b.dailyLimit)||b.dailyLimit<1||b.dailyLimit>100)throw Error("Use limite diário entre 1 e 100.");
 if(b.key!==undefined&&(typeof b.key!=="string"||b.key.length<8||b.key.length>512))throw Error("Chave inválida.");
 Object.assign(v.ai,{provider:b.provider,model:b.model,dailyLimit:b.dailyLimit,enabled:!!b.enabled,generation:(v.ai.generation||0)+1,...(b.key?{key:b.key}:{})});
 if(v.ai.enabled&&!v.ai.key)throw Error("Informe a chave privada.");
}
async function route(store,text,request=fetch){
 const terms=String(text).toLowerCase().match(/[a-zà-ÿ]+/g)||[];
 const minimized=[...new Set(terms.filter(term=>vocabulary.has(term)))].slice(0,30);
 if(!minimized.length)return null;
 const config=store.update(v=>{
   const a=v.ai;if(!a?.enabled||!a.key)throw Error("IA externa desativada.");
   const day=require("./calendar.cjs").dateToday();
   if(a.usage?.day!==day)a.usage={day,count:0};
   if(a.usage.count>=a.dailyLimit)throw Error("Limite diário da IA atingido.");
   a.usage.count++;return {...a};
 });
 const prompt='Retorne JSON {"agents":[inteiros]}. Selecione somente '+allowed.join(",")+'. Funções 1 resumo,3 categorias,4 auditoria,5 economia,6 orçamento/dívidas,7 previsão,8 investimentos,9 metas,11 relatórios,12 alertas. Sem ações ou valores. Termos permitidos: '+minimized.join(", ");
 let url,headers,body;
 if(config.provider==="openai"){
   url="https://api.openai.com/v1/chat/completions";headers={"Authorization":"Bearer "+config.key,"Content-Type":"application/json"};
   body={model:config.model,messages:[{role:"user",content:prompt}],response_format:{type:"json_object"},max_completion_tokens:256};
 }else{
   url="https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(config.model)+":generateContent";
   headers={"x-goog-api-key":config.key,"Content-Type":"application/json"};
   body={contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",maxOutputTokens:256}};
 }
 const response=await request(url,{method:"POST",headers,body:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(15000)});
 if(!response.ok){await response.body?.cancel();throw Error("O provedor de IA recusou a consulta. O modo local permanece disponível.");}
 const raw=await require("./network.cjs").readText(response,32768);
 const result=JSON.parse(raw);
 const content=config.provider==="openai"?result.choices?.[0]?.message?.content:result.candidates?.[0]?.content?.parts?.[0]?.text;
 const parsed=JSON.parse(content||"{}");
 if(!Array.isArray(parsed.agents)||!parsed.agents.length||parsed.agents.length>10||parsed.agents.some(id=>!allowed.includes(id)))throw Error("Resposta da IA fora das funções permitidas.");
 if(!store.read().ai?.enabled||store.read().ai.generation!==config.generation)throw Error("Consentimento da IA revogado durante a consulta.");
 return [...new Set(parsed.agents)];
}
module.exports={publicConfig,configure,route};
