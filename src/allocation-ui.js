(function(){
 const section=document.createElement("section");section.className="panel";
 section.innerHTML='<header><h2>Dividir compra por categoria</h2></header><p>A divisão mantém o total e as parcelas. Estornos parciais são distribuídos proporcionalmente.</p><label>Compra do mês<select id="allocationItem"></select></label><form id="allocationForm"><div id="allocationRows"></div><button type="button" id="allocationAdd">Adicionar parte</button><button type="submit">Ver prévia</button><button type="button" id="allocationRemove">Remover divisão</button></form><div id="allocationPreview" role="status"></div>';
 document.getElementById("v-cartoes").append(section);
 const el=id=>document.getElementById(id);
 function add(part={}){
  if(el("allocationRows").children.length>=20)return;
  const row=document.createElement("div");row.className="form";
  const category=document.createElement("select");category.setAttribute("aria-label","Categoria da parte");category.innerHTML=catOptions(part.cat,part.sub);
  const input=document.createElement("input");input.setAttribute("aria-label","Valor da parte em reais");input.inputMode="decimal";input.placeholder="Valor em R$";input.value=part.cents?fmtNum(part.cents/100):"";
  const remove=document.createElement("button");remove.type="button";remove.textContent="Remover parte";remove.onclick=()=>row.remove();
  row.append(category,input,remove);el("allocationRows").append(row);
 }
 function current(){return RAW_ITEMS.find(i=>i.id===el("allocationItem").value);}
 function load(){
  const item=current();el("allocationRows").replaceChildren();el("allocationPreview").replaceChildren();
  const parts=item&&(state.edicoes[item.id]||{}).allocations;
  if(parts)parts.forEach(add);else {add({cat:item?.cat,sub:item?.sub});add();}
 }
 function update(){
  const before=el("allocationItem").value;
  el("allocationItem").replaceChildren();
  for(const item of RAW_ITEMS.filter(i=>inM(i,selMonth)&&i.val>0)){
   const option=document.createElement("option");option.value=item.id;option.textContent=item.desc+" · "+BRL.format(item.val);el("allocationItem").append(option);
  }
  if([...el("allocationItem").options].some(o=>o.value===before))el("allocationItem").value=before;
  load();
 }
 el("allocationItem").onchange=load;el("allocationAdd").onclick=()=>add();
 el("allocationForm").onsubmit=event=>{
  event.preventDefault();
  const item=current(),out=el("allocationPreview");out.replaceChildren();
  if(!item){out.textContent="Escolha uma compra.";return;}
  try{
   const parts=validateAllocations([...el("allocationRows").children].map(row=>{
    const [cat,sub]=row.querySelector("select").value.split("||");
    return {cat,sub,cents:Math.round(parseValue(row.querySelector("input").value,false)*100)};
   }),Math.round(item.val*100));
   const text=document.createElement("p");text.textContent=parts.map(p=>(p.sub||p.cat)+" "+BRL.format(p.cents/100)).join(" · ");
   const button=document.createElement("button");button.type="button";button.textContent="Confirmar divisão";
   button.onclick=()=>{state.edicoes[item.id]={...(state.edicoes[item.id]||{}),allocations:parts};save();render();toast("Divisão aplicada. Salve a cópia no servidor para atualizar os agentes.");};
   out.append(text,button);
  }catch(error){out.textContent=error.message;}
 };
 el("allocationRemove").onclick=()=>{
  const item=current();if(!item||!confirm("Remover a divisão desta compra?"))return;
  if(state.edicoes[item.id])delete state.edicoes[item.id].allocations;
  save();render();
 };
 const original=window.render;window.render=function(){original();if(tab==="cartoes")update();};
 update();
})();
