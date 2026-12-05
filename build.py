#!/usr/bin/env python3
"""Monta o Leitor de Faturas num único HTML.

Uso:
  python3 build.py                                  # gera index.html com data/defaults.json (sem dados pessoais)
  python3 build.py --data private/dados.json --out private/leitor.html   # versão pessoal (não vai para o git)

O arquivo de dados é um JSON com:
  cfg   -> {cats:[{nome,tipo,grupo}], subs:[[sub,cat]], kw:[[palavra,sub]]}
  cards -> {"Banco|final": {fech:dia, venc:dia}}   (opcional)
  seed  -> {arquivos:[...], manuais:[...]}          (opcional: dados de exemplo)
"""
import argparse, json, os, base64

ROOT = os.path.dirname(os.path.abspath(__file__))

def build(data_path, out_path):
    rd = lambda p: open(os.path.join(ROOT, p), encoding="utf-8").read()
    tpl, app, pdf = rd("src/template.html"), rd("src/app.js"), rd("src/pdf-lines.js")
    tpl = tpl.replace("</style>", rd("src/design.css") + "\n" + rd("src/journey.css") + "\n" + rd("src/palette.css") + "\n" + rd("src/intro.css") + "\n" + rd("src/world-live.css") + "\n" + rd("src/home.css") + "\n" + rd("src/forms.css") + "\n</style>", 1)
    data = json.load(open(data_path, encoding="utf-8"))
    data.setdefault("cards", {}); data.setdefault("seed", {"arquivos": [], "manuais": []})
    emb = json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")
    tpl = tpl.replace("/*CORE-END*/", rd("src/capilux.js") + "\n" + rd("src/companies.js") + "\n" + rd("src/ofx.js") + "\n" + rd("src/allocations.js") + "\n" + rd("src/sharing.js") + "\nglobalThis.FINAN_QUESTIONS=" + json.dumps(json.load(open(os.path.join(ROOT,"data/journey/questions.json"))),ensure_ascii=False).replace("<","\\u003c") + ";\n" + rd("src/journey.js") + "\n" + rd("src/agent-skills.js") + "\n" + rd("src/world-progress.js") + "\n" + rd("src/capi-world.js") + "\n/*CORE-END*/")
    pdf = pdf[pdf.index("/*PDF-START*/"):pdf.index("/*PDF-END*/") + len("/*PDF-END*/")]
    out = tpl.replace("__EMB__", emb).replace("/*PDF-PLACEHOLDER*/", pdf).replace("/*APP-PLACEHOLDER*/", app + "\n" + (rd("src/connection.js") + "\n" + rd("src/offline-profile.js") + "\n" + rd("src/intelligence.js") + "\n" + rd("src/navigation.js") + "\n" + rd("src/free-entry.js") + "\n" + rd("src/simulations.js") + "\n" + rd("src/allocation-ui.js") + "\n" + rd("src/investment-details.js") + "\n" + rd("src/intelligence-tabs.js") + "\n" + rd("src/completion-ui.js") + "\n" + rd("src/sharing-ui.js") + "\n" + rd("src/components.js") + "\n" + rd("src/characters.js") + "\n" + rd("src/server-ui.js") + "\n" + rd("src/experience.js") + "\n" + rd("src/journey-ui.js") + "\n" + "globalThis.FINAN_WORLD_FRAMES=" + json.dumps(json.load(open(os.path.join(ROOT,"assets/world-live/frames.json"))), ensure_ascii=False).replace("<", "\\u003c") + ";\n" + rd("src/world-routine.js") + "\n" + rd("src/world-live.js") + "\n" + rd("src/world-ui.js") + "\n" + rd("src/profiles-ui.js") + "\n" + rd("src/family-simulations-ui.js") + "\n" + rd("src/family-ui.js") + "\n" + rd("src/capilux-ui.js") + "\n" + rd("src/intro-ui.js") + "\n" + rd("src/tutorial.js") + "\n" + rd("src/share-link.js") + "\n" + rd("src/home.js") + "\n" + rd("src/chat-ui.js")).replace("__CAPI_AVATAR__", "data:image/png;base64," + base64.b64encode(open(os.path.join(ROOT,"app/capi-avatar.png"),"rb").read()).decode()).replace("__CAPI__", "data:image/png;base64," + base64.b64encode(open(os.path.join(ROOT,"app/capi.png"),"rb").read()).decode()))
    # caracteres invisíveis viram escapes para o arquivo ficar limpo
    for ch, esc in (("�", "\\uFFFD"), ("﻿", "\\ufeff"), ("­", "\\u00ad"), (" ", "\\u00a0")):
        out = out.replace(ch, esc)
    i = out.index("<style>"); head, rest = out[:i], out[i:]; j = rest.index("</style>") + len("</style>")
    full = ("<!doctype html>\n<html lang=\"pt-BR\">\n<head>\n<meta charset=\"utf-8\">\n"
            "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
            "<meta name=\"description\" content=\"Capilux: inteligência que ilumina seu futuro. Finanças, metas e investimentos com privacidade.\">\n"
            + head + rest[:j] + "\n</head>\n<body>\n" + rest[j:] + "\n</body>\n</html>\n")
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    open(out_path, "w", encoding="utf-8").write(full)
    print(f"{out_path}: {len(full.encode('utf-8'))} bytes")

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=os.path.join(ROOT, "data", "defaults.json"))
    ap.add_argument("--out", default=os.path.join(ROOT, "index.html"))
    a = ap.parse_args()
    build(a.data, a.out)
