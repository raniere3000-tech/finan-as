#!/usr/bin/env python3
"""Importa os sprites aprovados sem modificar imagens nem dados financeiros.
Uso: python3 scripts/import-world-assets.py /caminho/CAPILUX_SPRITES_MUNDO_VIVO.zip
Também aceita o HTML interativo com imagens incorporadas.
"""
from pathlib import Path
from zipfile import ZipFile
import base64, json, re, sys, struct, hashlib
ROOT=Path(__file__).resolve().parents[1]
NAMES=['capi_movimento','capibella_movimento','capi_atividades','capibella_atividades','arvores_vento','jardim_detalhes','agua_casa_luz','jardim_fundo_dia']
def main():
    if len(sys.argv)!=2:
        raise SystemExit(__doc__)
    source=Path(sys.argv[1]).expanduser()
    files={}
    if source.suffix.lower()=='.zip':
        with ZipFile(source) as z:
            for stem in NAMES:
                matches=[i for i in z.infolist() if Path(i.filename).name==stem+'.png']
                if len(matches)!=1 or matches[0].file_size>12*1024*1024:
                    raise ValueError('Imagem ausente, duplicada ou grande demais: '+stem)
                files[stem]=z.read(matches[0])
    else:
        text=source.read_text(encoding='utf-8')
        match=re.search(r'<script id="data" type="application/json">([\s\S]*?)</script>',text)
        if not match:
            raise ValueError('HTML interativo incompatível.')
        data=json.loads(match.group(1))['images']
        for stem in NAMES:
            url=data['background' if stem=='jardim_fundo_dia' else stem]
            if not url.startswith('data:image/png;base64,'):
                raise ValueError('Imagem incorporada inválida.')
            files[stem]=base64.b64decode(url.split(',',1)[1],validate=True)
    manifest={'schema':1,'assets':{}}
    for stem,content in files.items():
        if content[:8]!=b'\x89PNG\r\n\x1a\n' or len(content)<33:
            raise ValueError('PNG inválido: '+stem)
        width,height=struct.unpack('>II',content[16:24])
        if not (256<=width<=4096 and 256<=height<=4096):
            raise ValueError('Dimensões inválidas: '+stem)
        if stem!='jardim_fundo_dia' and content[25] not in (4,6):
            raise ValueError('O atlas precisa preservar o canal alfa: '+stem)
        manifest['assets'][stem]={'file':stem+'.png','width':width,'height':height,'sha256':hashlib.sha256(content).hexdigest()}
    out=ROOT/'assets/world-live'
    out.mkdir(parents=True,exist_ok=True)
    # Valida o pacote inteiro antes de escrever. Nunca extrai caminhos do ZIP.
    for stem,content in files.items():
        dest=out/(stem+'.png')
        if dest.exists() and hashlib.sha256(dest.read_bytes()).digest()!=hashlib.sha256(content).digest():
            raise ValueError('Imagem existente diferente; preserve uma cópia antes de substituir: '+dest.name)
    for stem,content in files.items():
        (out/(stem+'.png')).write_bytes(content)
    # Versão WebP (≈80% menor) que o app carrega primeiro; o PNG original fica como reserva.
    from PIL import Image
    for png in sorted(out.glob('*.png')):
        Image.open(png).save(png.with_suffix('.webp'),'WEBP',quality=90,alpha_quality=100,method=6)
    (out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Oito imagens importadas em assets/world-live. Execute python3 build.py e confira o mundo.')
if __name__=='__main__':
    main()
