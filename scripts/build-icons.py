#!/usr/bin/env python3
"""Export the four approved, rebranded assets. Originals remain unchanged.
Requires Pillow only for developer asset export; app has no new dependency.
The source sheet was rebranded with image_gen (text-localization), preserving
four characters and positions, no financial data. Crops explicitly requested.
"""
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent
source = Image.open(ROOT / 'assets/brand/capilux-icons-source.png').convert('RGB')
# Entire rounded frames; equal aspect preserved with green letterboxing.
boxes = [(20, 64, 548, 698), (566, 64, 1080, 698), (1095, 64, 1615, 698), (1634, 64, 2167, 698)]
for name, box in zip(['couple', 'capi', 'capibella', 'family'], boxes):
    crop = source.crop(box)
    for size in [32, 180, 192, 512]:
        image = Image.new('RGB', (size, size), '#123D35')
        art = crop.copy()
        art.thumbnail((size, size), Image.Resampling.LANCZOS)
        image.paste(art, ((size-art.width)//2, (size-art.height)//2))
        image.save(ROOT / f'app/icons/{name}-{size}.png', optimize=True)
    mask = Image.new('RGB', (512, 512), '#123D35')
    art = crop.copy()
    # All artwork inside center 70%: safe in the maskable radius-40% circle.
    art.thumbnail((356, 356), Image.Resampling.LANCZOS)
    mask.paste(art, ((512-art.width)//2, (512-art.height)//2))
    mask.save(ROOT / f'app/icons/{name}-maskable-512.png', optimize=True)
for size in [192, 512]:
    (ROOT / f'app/icon-{size}.png').write_bytes((ROOT / f'app/icons/couple-{size}.png').read_bytes())
