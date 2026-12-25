"""Makes everything in ../pictures. Needs: pip install playwright pillow, then playwright install chromium"""
import base64, io, json, pathlib
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / 'pictures'
SLICES, SLICE = 72, 72                      # the field is 72 slices, each 72 pixels wide
SCALE = SLICES * SLICE / 6.283185           # pixels per unit of slope
TOP, BOTTOM = .55, -1.0
HERO = [-.16, .16, -.55, -.1]
FLAGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']

with sync_playwright() as p:
    page = p.chromium.launch(args=FLAGS).new_page()
    page.set_default_timeout(0)
    page.on('pageerror', lambda e: print('error', e))
    page.goto((HERE / 'render.html').resolve().as_uri())
    def shot(call):
        return Image.open(io.BytesIO(base64.b64decode(page.evaluate(call).split(',')[1]))).convert('RGBA')

    height = round((TOP - BOTTOM) * SCALE)
    field = Image.new('RGB', (SLICES * SLICE, height))
    for i in range(SLICES):
        s = shot(f'slice({i}, {SLICES}, {BOTTOM}, {TOP}, {SLICE * 2}, {height * 2})').convert('RGB')
        field.paste(s.resize((SLICE, height), Image.BOX), (i * SLICE - SLICE // 2, 0))
        if i == 0: field.paste(s.resize((SLICE, height), Image.BOX).crop((0, 0, SLICE // 2, height)), (field.width - SLICE // 2, 0))
    field.save(OUT / 'field.webp', quality=80, method=6)

    w, h = round((HERO[1] - HERO[0]) * SCALE * 1.8), round((HERO[3] - HERO[2]) * SCALE * 1.8)
    for name, turn in (('back', 0), ('title', .35)):
        for part in ('body', 'scarf'):
            shot(f'hero({turn}, "{part}", {json.dumps(HERO)}, {w * 2}, {h * 2})').resize((w, h), Image.LANCZOS).save(OUT / f'mira-{name}-{part}.webp', quality=90)
    for name in page.evaluate('Object.keys(MODELS)'):
        shot(f'animal("{name}", 720)').resize((360, 360), Image.LANCZOS).save(OUT / f'{name}.webp', quality=90)
    for i in range(3):
        shot(f'tuft({i * 1.3}, 480)').resize((160, 160), Image.LANCZOS).save(OUT / f'grass-{i}.webp', quality=88)
    print('trees', page.evaluate('JSON.stringify(w.trees.map(t => t.map(v => Math.round(v))))'))
