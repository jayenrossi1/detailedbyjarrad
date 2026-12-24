"""Render the stand-in pictures from the real scene, framed by the real page."""
from page import *
import os
OUT = ROOT + '/img/stills'; os.makedirs(OUT, exist_ok=True)
WANT = {'hero': (0, {}), 'dirt': (.45, {}), 'wash': (.42, {}), 'polish': (.5, {'torch2': [1.52, -.14]}), 'beads': (.4, {}), 'inside': (.6, {}), 'done': (.4, {}), 'cloth': (0, {'light': [-.25, .32]}), 'finale': (0, {})}
only = sys.argv[1].split(',') if len(sys.argv) > 1 else list(WANT)
sv = serve(); total = 0
try:
    with sync_playwright() as p:
        for kind, W, H, dpr, size in (('wide', 1440, 810, 2.2222, (1600, 900)), ('tall', 390, 844, 4, (780, 1688))):
            b, pg = open_page(p, W, H, dpr=dpr); pg.add_style_tag(content='.draft-bar{display:none!important}.hero{--bar:0px!important}'); ready(pg)
            for n in only:
                at, x = WANT[n]
                pg.evaluate("""([n, at]) => { document.documentElement.style.scrollBehavior = 'auto'; DBJ.layout(); const s = DBJ.state().stops.filter(q => q.name === n)[0]; window.scrollTo(0, s.a + at * (s.z - s.a)); }""", [n, at]); pg.wait_for_timeout(80)
                pg.evaluate('([n, at, x]) => DBJ.still(n, at, x)', [n, at, x]); u = pg.evaluate("() => document.getElementById('studio-canvas').toDataURL('image/png')")
                im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB').resize(size, Image.LANCZOS); f = f'{OUT}/{n}-{kind}.webp'; im.save(f, quality=80 if n == 'hero' else 46 if n == 'beads' else 72, method=6); total += os.path.getsize(f); print(n, kind, im.size, os.path.getsize(f))
            b.close()
finally: sv.terminate()
print('total', total)
