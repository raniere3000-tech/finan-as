/*PDF-START*/
// Group pdf.js text items into visual lines (top to bottom, left to right)
function pdfItemsToLines(items){
  const rows=[];
  for(const it of items){
    if(!it.str || !it.str.trim()) continue;
    const x=it.transform[4], y=it.transform[5], w=it.width||0;
    let row=rows.find(r=>Math.abs(r.y-y)<2.5);
    if(!row){ row={y, parts:[]}; rows.push(row); }
    row.parts.push({x, w, s:it.str});
  }
  rows.sort((a,b)=>b.y-a.y);
  return rows.map(r=>{
    r.parts.sort((a,b)=>a.x-b.x);
    let out="", end=null;
    for(const p of r.parts){
      if(end!==null) out += (p.x-end>6) ? "   " : (p.x-end>0.5 ? " " : "");
      out+=p.s; end=p.x+p.w;
    }
    return out.replace(/\s+$/,"");
  });
}
const PDF_BANKS=[[/mercado\s*pago/i,"Mercado Pago"],[/nubank|nu pagamentos/i,"Nubank"],[/\bc6\s*bank\b|banco c6/i,"C6"],
  [/ita[uú]/i,"Itaú"],[/bradesco/i,"Bradesco"],[/santander/i,"Santander"],[/banco inter\b|\binter&co/i,"Inter"],
  [/picpay/i,"PicPay"],[/caixa econ/i,"Caixa"],[/banco do brasil|ourocard/i,"Banco do Brasil"],[/\bwill bank\b/i,"Will Bank"],[/neon/i,"Neon"]];
// Turn the lines of a card statement PDF into a ';' CSV the reader (and the planilha) understands
function pdfLinesToCsv(lines){
  const all=lines.join("\n");
  let bank="Banco novo"; for(const [re,n] of PDF_BANKS){ if(re.test(all)){ bank=n; break; } }
  let ref=null;
  let m=all.match(/venc(?:imento|e em)[^\d\n]{0,25}(\d{2})\/(\d{2})\/(\d{4})/i) || all.match(/emitida em[^\d\n]{0,10}(\d{2})\/(\d{2})\/(\d{4})/i);
  if(m) ref=new Date(+m[3],+m[2]-1,+m[1]);
  if(!ref){ let best=null; for(const d of all.matchAll(/(\d{2})\/(\d{2})\/(20\d{2})/g)){ const dt=new Date(+d[3],+d[2]-1,+d[1]); if(!best||dt>best) best=dt; } ref=best||new Date(); }
  const out=[], raw2=[]; let fin="", sinalExplicito=false;
  const RX=/^(\d{2})\/(\d{2})(?:\/(\d{2,4}))?\s+(.+?)\s+(?:parcela\s+(\d+)\s*(?:de|\/)\s*(\d+)\s+)?([-+]?\s*R\$\s*[-+]?\s*[\d.]+,\d{2}|[-+]?\s*[\d.]+,\d{2})\s*(-)?$/i;
  for(const raw of lines){
    const line=raw.trim();
    const c=line.match(/cart[aã]o[^\n]*?\[\s*[*•xX.\s\d]*?(\d{4})\s*\]/i) || line.match(/final\s*(?:do cart[aã]o)?\s*[:\-]?\s*(\d{4})\b/i);
    if(c && !RX.test(line)){ fin=c[1]; continue; }
    const t=line.match(RX); if(!t) continue;
    let desc=t[4].trim();
    if(/^total\b|^subtotal|^saldo/i.test(desc)) continue;
    if(!/[A-Za-zÀ-ÿ]{2}/.test(desc) || /^R\$/i.test(desc)) continue;
    let pm=desc.match(/\s+parcela\s+(\d+)\s*(?:de|\/)\s*(\d+)$/i); let n=t[5], N=t[6];
    if(pm){ n=pm[1]; N=pm[2]; desc=desc.slice(0,pm.index).trim(); }
    const dd=+t[1], mm=+t[2]; let y=t[3]? +t[3] : ref.getFullYear(); if(y<100) y+=2000;
    if(!t[3] && mm>ref.getMonth()+1) y-=1;
    let vtxt=t[7].replace(/R\$/i,"").replace(/\s/g,""); let neg=vtxt.includes("-")||!!t[8];
    if(neg) sinalExplicito=true;
    raw2.push({desc, neg});
    vtxt=vtxt.replace(/[-+]/g,"");
    if(/pagamento|pagto\.?\s|pgto/i.test(desc)) neg=true;
    const val=(neg?"-":"")+vtxt;
    out.push([String(dd).padStart(2,"0")+"/"+String(mm).padStart(2,"0")+"/"+y, desc.replace(/;/g,","), n?`${n} de ${N}`:"", val, fin, bank].join(";"));
  }
  // extrato de CONTA (não é fatura): fala em extrato e tem saldo, ou é o "Extrato personalizado" do C6 (Entradas/Saídas por mês,
  // data de lançamento e contábil). Vira "Data;Descrição;Identificador;Valor;Saldo;Banco" para o app ler como extrato.
  // O sinal vem do próprio PDF quando ele mostra "-R$"; senão, pelo texto (Entrada/recebido = +, Saída/débito/pagamento = −).
  const ehConta=/extrato/i.test(all) && !/fatura|limite (total|dispon)/i.test(all) &&
    (/saldo/i.test(all) || /entradas:\s*R\$/i.test(all) || /lan[cç]amento\s+cont[aá]bil|data\s+cont[aá]bil/i.test(all));
  if(ehConta && out.length){ const r=pdfContaCsv(out.map((l,i)=>{ const c=l.split(";"); return [c[0], raw2[i].desc, c[3]]; }), bank, sinalExplicito, ref);
    // totais do mês que o C6 escreve: "Novembro 2026 ( 01/11/2026 - 30/11/2026 ) Entradas: R$ 935,17 • Saídas: R$ 920,75"
    const cv=x=>Math.round(parseFloat(x.replace(/\./g,"").replace(",","."))*100), meses=[];
    for(const l of lines){ const m=l.match(/\(\s*\d{2}\/(\d{2})\/(\d{4})\s*-[^)]*\)\s*Entradas:\s*R\$\s*([\d.]+,\d{2}).*?Sa[ií]das:\s*R\$\s*([\d.]+,\d{2})/i); if(m) meses.push({M:+m[2]*12+(+m[1]-1),ent:cv(m[3]),sai:cv(m[4])}); }
    if(meses.length) r.totais={meses};
    return r; }
  const head = bank==="Mercado Pago" ? "Data;Movimentações;Parcela;Valor em R$;Final do cartão;Banco" : "Data;Descrição;Parcela;Valor;Final do cartão;Banco";
  return {bank, ref, count:out.length, text: out.length? head+"\n"+out.join("\n") : ""};
}
// linhas [data, descrição (pode começar com a data contábil e "Tipo   Descrição"), valor] -> CSV de extrato de conta
function pdfContaCsv(rows, bank, sinalExplicito, ref){
  const conta=rows.map(([data,bruta,val])=>{ let v=String(val); const neg=v.startsWith("-"); v=v.replace(/^-/,"");
    // tira a 2ª data (contábil) e separa "Tipo   Descrição" (colunas do C6)
    const partes=String(bruta).replace(/^\d{2}\/\d{2}(\/\d{2,4})?\s+/,"").trim().split(/\s{3,}/).map(x=>x.trim()).filter(Boolean);
    const tipo=partes.length>1? partes[0] : "", desc=partes.length>1? partes.slice(1).join(" ") : partes[0]||"";
    const d=(tipo && !/^pix\b/i.test(desc) && !/^(entrada|sa[ií]da)\b/i.test(tipo) ? desc+" ("+tipo+")" : desc).replace(/;/g,",");
    const txt=tipo+" "+desc;
    const sinal= neg? "-" : sinalExplicito? "" : /^(entrada|cr[eé]dito|pix recebido|recebid|transfer[eê]ncia recebida|estorno|rendimento|resgate|dep[oó]sito)/i.test(txt)? "" : /sa[ií]da|d[eé]bito|pagamento|enviad|compra|tarifa|saque|aplica[cç]|transfer[eê]ncia enviada/i.test(txt)? "-" : /recebid|entrada/i.test(txt)? "" : "-";
    return [data, d, "", sinal+v, "", bank].join(";"); });
  return {bank, ref, count:conta.length, conta:true, text:"Data;Descrição;Identificador;Valor;Saldo;Banco\n"+conta.join("\n")};
}
// PDF de extrato de conta lido como FATURA por versões antigas (ex.: C6 "19/11 Entrada PIX Pix recebido de ...").
// Converte o texto guardado para extrato, sem precisar importar o PDF de novo. Devolve null se não for o caso.
const RX_TIPO_CONTA=/^\d{2}\/\d{2}\s+(entrada|sa[ií]da|pix|pagamento|d[eé]bito|cr[eé]dito|transfer[eê]ncia|estorno|tarifa|saque|resgate|aplica[cç][aã]o|dep[oó]sito|boleto)/i;
function pdfLegadoParaConta(text){
  const L=String(text||"").split(/\r?\n/).filter(x=>x.trim()); if(L.length<2 || !/;Final do cart[aã]o;Banco$/i.test(L[0])) return null;
  const rows=L.slice(1).map(l=>l.split(";")); if(rows.some(r=>r.length<6)) return null;
  const tipados=rows.filter(r=>RX_TIPO_CONTA.test(r[1].trim())).length; if(tipados<Math.max(1,rows.length*0.6)) return null;
  return pdfContaCsv(rows.map(r=>[r[0],r[1],r[3]]), rows[0][5]||"Banco novo", rows.some(r=>String(r[3]).trim().startsWith("-")), null);
}
/*PDF-END*/
if(typeof module!=="undefined") module.exports={pdfItemsToLines,pdfLinesToCsv,pdfLegadoParaConta};
