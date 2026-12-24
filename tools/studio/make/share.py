"""The picture shown when someone shares the link."""
from page import *
sv = serve()
try:
    with sync_playwright() as p:
        b, pg = open_page(p, 1200, 630, dpr=2); pg.add_style_tag(content='.draft-bar,.site-head,.hero__do,.hero__rating,.cloth-ring{display:none!important}.hero{--bar:0px!important}.hero__row{justify-content:center!important;order:3}.hero__say{max-width:none!important}.hero__say .lead{max-width:none!important;font-size:1.9rem;font-weight:600;text-align:center}.hero__foot{gap:1.1rem!important;padding-bottom:1.6rem!important}.hero__foot{animation:none!important}'); ready(pg)
        pg.evaluate("DBJ.layout()"); print(pg.evaluate("DBJ.still('hero', 0, {dust: 0, mud: 0, mask: 0, run: 9, head: 7, spots: 5})")); pg.wait_for_timeout(2500)
        im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((1200, 630), Image.LANCZOS); im.save(ROOT + '/img/og.jpg', quality=86, optimize=True, progressive=True); b.close()
finally: sv.terminate()
import os; print(os.path.getsize(ROOT + '/img/og.jpg'))
