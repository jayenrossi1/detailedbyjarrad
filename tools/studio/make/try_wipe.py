"""Step the real loop by hand: ghost wipe, wiping with a mouse, sweep, towns, colours, finale."""
from page import *
sv = serve(); ims = []
def grab(pg): ims.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((960, 540)))
def steps(pg, n, ms=33):
    r = None
    for i in range(n): T[0] += ms; r = pg.evaluate('t => { const r = DBJ.step(t); return {more:r.more, clean:r.hero.clean, done:r.hero.done, sweep:r.hero.sweep, touched:r.hero.touched, idle:r.hero.idle, wiped:r.wiped, now:r.now, car:r.car, arrive:r.arrive, ys:r.ys}; }', T[0])
    return r
T = [1000]
try:
    with sync_playwright() as p:
        b, pg = open_page(p, 1440, 810); pg.evaluate("document.documentElement.style.scrollBehavior='auto'"); ready(pg)
        print('first', steps(pg, 1)); pg.wait_for_timeout(1500)
        r = steps(pg, 45, 50); print('ghost at 2.3 s', r); 
        r = steps(pg, 18, 50); print('ghost', r); pg.wait_for_timeout(300); grab(pg)
        r = steps(pg, 40, 50); print('after ghost', r)
        # wipe with the mouse over the ute
        import math
        pts = []
        for row, yy in enumerate(range(270, 540, 34)):
            xs = list(range(410, 960, 30)); xs = xs if row % 2 == 0 else xs[::-1]; pts += [(x, yy) for x in xs]
        half = False
        for i, (x, yy) in enumerate(pts):
            pg.mouse.move(x, yy)
            if i % 6 == 0: r = steps(pg, 1)
            if not half and r['clean'] > .45: half = True; pg.wait_for_timeout(300); grab(pg); print('half way at point', i, 'of', len(pts), r['clean'])
            if r['sweep'] >= 0: print('spotless at point', i, 'of', len(pts), r['wiped']); break
        print('end', r); r = steps(pg, 10, 50); pg.wait_for_timeout(200); grab(pg); print('sweep', r['sweep']); r = steps(pg, 30, 50); grab(pg); print('done', r); print('settled', steps(pg, 60, 33)['more'])
        for l in pg.logs:
            if 'GL Driver' not in l: print('log', l[:400])
        b.close()
finally: sv.terminate()
S = Image.new('RGB', (960 * 2 + 8, 540 * 2 + 8), (60, 60, 60))
for i, im in enumerate(ims[:4]): S.paste(im, ((i % 2) * 968, (i // 2) * 548))
S.save(SHOTS + '/l1.png')
