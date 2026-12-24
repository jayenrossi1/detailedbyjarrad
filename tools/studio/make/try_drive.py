from page import *
sv = serve(); ims = []; T = [1000]
def grab(pg): pg.wait_for_timeout(250); ims.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((800, 450)))
def steps(pg, n, ms=50):
    r = None
    for i in range(n): T[0] += ms; r = pg.evaluate('t => { const r = DBJ.step(t); return {now:r.now, car:r.car, arrive:r.arrive, ys:Math.round(r.ys)}; }', T[0])
    return r
def to(pg, name, at):
    pg.evaluate("([n, at]) => { DBJ.layout(); const s = DBJ.state().stops.filter(q => q.name === n)[0]; window.scrollTo(0, s.a + at * (s.z - s.a)); }", [name, at]); pg.wait_for_timeout(100)
try:
    with sync_playwright() as p:
        b, pg = open_page(p, 1440, 810); pg.evaluate("document.documentElement.style.scrollBehavior='auto'"); ready(pg); steps(pg, 1); pg.wait_for_timeout(1200)
        to(pg, 'done', .4); steps(pg, 26); pg.click('.colour:nth-of-type(5)'); print('red', pg.inner_text('#colour-name')); steps(pg, 9); grab(pg); steps(pg, 25); grab(pg)
        to(pg, 'map', 1); steps(pg, 30); print(steps(pg, 1)); pg.click('[data-town="5"]'); print(pg.inner_text('#town-cta'), pg.get_attribute('#town-cta', 'href')); steps(pg, 22); grab(pg); print(steps(pg, 20)); grab(pg); print(steps(pg, 75)); grab(pg)
        pg.click('[data-town="2"]'); steps(pg, 45); grab(pg); steps(pg, 80); print('asker town', pg.evaluate("document.querySelector('input[name=ask-town]:checked').value"))
        to(pg, 'finale', 0); r = steps(pg, 12); print(r); grab(pg); r = steps(pg, 18); print(r); grab(pg); r = steps(pg, 45); print(r); grab(pg)
        for l in pg.logs:
            if 'GL Driver' not in l: print('log', l[:400])
        b.close()
finally: sv.terminate()
S = Image.new('RGB', (808 * 3 - 8, 458 * ((len(ims) + 2) // 3) - 8), (60, 60, 60))
for i, im in enumerate(ims): S.paste(im, ((i % 3) * 808, (i // 3) * 458))
S.save(SHOTS + '/l2.png')
