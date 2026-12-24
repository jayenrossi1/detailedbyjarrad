"""Fingers: sideways wipes, up and down scrolls, a drag moves the inspection light, taps drive the ute."""
from page import *
sv = serve(); t = [1000]
def steps(pg, n, ms=40):
    r = None
    for i in range(n): t[0] += ms; r = pg.evaluate('t => { const r = DBJ.step(t); return {clean:r.hero.clean, touched:r.hero.touched, now:r.now, town:r.car.town, driving:r.car.driving, ys:r.ys, more:r.more}; }', t[0])
    return r
try:
    with sync_playwright() as p:
        b, pg = open_page(p, 390, 844, dpr=1, touch=True); ready(pg); steps(pg, 2); pg.wait_for_timeout(900); c = pg.context.new_cdp_session(pg)
        def drag(pts, wait=16):
            c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': pts[0][0], 'y': pts[0][1]}]})
            for x, y in pts[1:]: c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]}); pg.wait_for_timeout(wait)
            c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(120)
        print('start', steps(pg, 1)); drag([(60 + i * 12, 300) for i in range(24)]); r = steps(pg, 3); print('sideways: clean', round(r['clean'], 2), 'scrolled', pg.evaluate('scrollY'))
        for y in (250, 275, 325, 345, 230): drag([(60 + i * 12, y) for i in range(24)]); 
        r = steps(pg, 3); print('five more: clean', round(r['clean'], 2), 'scrolled', pg.evaluate('scrollY')); steps(pg, 50); print('text', pg.inner_text('#wipe-text'))
        drag([(200, 600 - i * 14) for i in range(26)]); pg.wait_for_timeout(900); y1 = pg.evaluate('scrollY'); print('upwards: scrolled', y1)
        pg.evaluate("""() => { document.documentElement.style.scrollBehavior='auto'; DBJ.layout(); const s = DBJ.state().stops.filter(q => q.name === 'polish')[0]; window.scrollTo(0, s.a + .5 * (s.z - s.a)); }"""); steps(pg, 40); T = pg.evaluate("DBJ.state().S.uTorch"); y0 = pg.evaluate('scrollY')
        drag([(80 + i * 9, 230) for i in range(24)]); steps(pg, 12); print('light', [round(v, 2) for v in T[:2]], '->', [round(v, 2) for v in pg.evaluate("DBJ.state().S.uTorch")[:2]], 'scrolled', pg.evaluate('scrollY') - y0)
        pg.evaluate("""() => { const s = DBJ.state().stops.filter(q => q.name === 'map')[0]; window.scrollTo(0, s.z); }"""); steps(pg, 40); pg.tap('[data-town="3"]'); r = steps(pg, 5); print('tap town', r['town'], 'driving', r['driving'], pg.inner_text('#town-cta')); steps(pg, 90); r = steps(pg, 1); print('arrived', r['driving'])
        lab = pg.evaluate("() => [...document.querySelectorAll('.town-label')].filter(e => e.style.opacity === '1').map(e => { const r = e.querySelector('b').getBoundingClientRect(); return [e.innerText, Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; })"); print('labels on screen', lab)
        other = [l for l in lab if l[0].upper() != 'YUNGABURRA']
        if other: pg.touchscreen.tap(other[0][1], other[0][2]); r = steps(pg, 4); print('tap label', other[0][0], '-> town', r['town'], 'driving', r['driving'])
        print('errors', [l for l in pg.logs if 'GL Driver' not in l][:5]); b.close()
finally: sv.terminate()
