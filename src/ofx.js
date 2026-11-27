function parseOfx(text) {
  if (text.length > 8 * 1024 * 1024 || /<!DOCTYPE|<!ENTITY/i.test(text)) throw Error("OFX inválido.");
  const field = (block, tag) => block.match(new RegExp("<" + tag + ">\\s*([^<\\r\\n]+)", "i"))?.[1].trim() || "";
  const number = value => /^-?\d{1,12}(\.\d{1,2})?$/.test(value) ? Math.round(Number(value) * 100) : null;
  const date = value => {
    const m = value.match(/^(\d{4})(\d{2})(\d{2})/);
    if (!m || +m[1] < 1900 || +m[1] > 2200) return "";
    return parseDate(m.slice(1).join("-")) ? m.slice(1).join("-") : "";
  };
  const statements = [...text.matchAll(/<(BANKMSGSRSV1|CREDITCARDMSGSRSV1)>[\s\S]*?<\/\1>/gi)];
  const currency = field(text, "CURDEF");
  if (statements.length !== 1 || !/<BANKTRANLIST>/i.test(text) || (currency && currency !== "BRL")) throw Error("Use um extrato OFX em reais, de uma única conta.");
  const card = /<CCACCTFROM>/i.test(text);
  const account = [field(text,"BANKID"),field(text,"ACCTID")].join("|");
  const bank = field(text,"ORG") || field(text,"BANKID") || "OFX";
  const entries = [...text.matchAll(/<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi)].map(([, block]) => {
    const day = date(field(block,"DTPOSTED"));
    const amount = number(field(block,"TRNAMT"));
    const description = (field(block,"MEMO") || field(block,"NAME") || "Movimentação OFX").slice(0,300);
    if (!day || amount === null) throw Error("OFX contém lançamento inválido.");
    return { day, amount, description, payer:field(block,"NAME").slice(0,100), fitid:field(block,"FITID"), type:field(block,"TRNTYPE") };
  });
  if (!entries.length || entries.length > 12000) throw Error("OFX vazio ou acima do limite de linhas.");
  return { card, account, bank, entries, balance:number(field(text,"BALAMT")), balanceDate:date(field(text,"DTASOF")) };
}
