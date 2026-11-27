(function(){
  const panel=document.createElement("div");panel.className="panel";
  panel.innerHTML='<header><h2>Lançar por texto</h2></header><form id="freeEntryForm" class="form"><label>Descrição e valor<input id="freeEntryText" required maxlength="300" placeholder="Mercado R$ 85,90"></label><label>Data<input id="freeEntryDate" type="date" required></label><label>Tipo<select id="freeEntryType"><option>Saída</option><option>Entrada</option></select></label><button>Ver prévia</button></form><div id="freeEntryPreview" role="status"></div>';
  document.getElementById("v-lancamentos").prepend(panel);
  document.getElementById("freeEntryDate").value=isoD(new Date());
  document.getElementById("freeEntryForm").onsubmit=event=>{
    event.preventDefault();
    const text=document.getElementById("freeEntryText").value.trim();
    const match=text.match(/(?:R\$\s*)?(\d+(?:\.\d{3})*,\d{2}|\d+\.\d{2}|\d+)\s*$/);
    const out=document.getElementById("freeEntryPreview");out.replaceChildren();
    if(!match){out.textContent="Coloque o valor ao final, por exemplo Mercado R$ 85,90.";return;}
    const raw=match[1],value=raw.includes(",")?parseValue(raw,false):Number(raw);
    const description=text.slice(0,match.index).trim();
    const date=document.getElementById("freeEntryDate").value;
    if(!description||!Number.isFinite(value)||value<=0||value>100000000||!date||!parseDate(date)){out.textContent="Confira descrição, valor e data.";return;}
    const type=document.getElementById("freeEntryType").value;
    const category=categorize(description,"",cfg,state.regras);
    const preview=document.createElement("p");preview.textContent=description+" · "+BRL.format(value)+" · "+date+" · "+type+" · "+category.cat;
    const confirm=document.createElement("button");confirm.type="button";confirm.textContent="Confirmar lançamento";
    confirm.onclick=()=>{
      state.manuais.push({id:"manual:"+crypto.randomUUID(),date,desc:description,tipo:type,cat:category.cat,sub:category.sub,meio:"Pix",val:Math.round(value*100)/100,parc:1});
      save();render();out.replaceChildren();document.getElementById("freeEntryText").value="";toast("Lançamento confirmado.");
    };
    out.append(preview,confirm);
  };
})();
