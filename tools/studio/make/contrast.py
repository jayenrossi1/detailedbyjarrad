"""Worst-case contrast of the words over the live scene: draw each stop, hide the words, measure what is behind them."""
from page import *
import numpy as np
def lum(a): a = a.astype(float) / 255; a = np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); return a @ np.array([.2126, .7152, .0722])
STOPS = [('hero', 0, {}), ('dirt', .1, {}), ('dirt', .9, {}), ('wash', .05, {}), ('wash', .5, {}), ('wash', .95, {}), ('polish', .1, {}), ('polish', .5, {}), ('beads', .1, {}), ('beads', .9, {}), ('inside', .1, {}), ('inside', .9, {}), ('done', .5, {}), ('done', .5, {'colour': 'silver'}), ('map', 0, {}), ('map', 1, {}), ('cloth', 0, {'light': [.5, .4]}), ('finale', 0, {'arrive': .3}), ('finale', 0, {})]
sv = serve()
try:
    with sync_playwright() as p:
        for W, H in ((1440, 810), (390, 844), (1024, 768), (844, 390)):
            b, pg = open_page(p, W, H); ready(pg); shot(pg, 'hero', 0); worst = []
            for n, at, x in STOPS:
                shot(pg, n, at, x)
                T = pg.evaluate("""n => { const s = document.querySelector(`[data-station="${n}"]`), out = [], w = document.createTreeWalker(s, 4); while (w.nextNode()) { const t = w.currentNode, e = t.parentElement; if (!t.data.trim() || !e.checkVisibility({checkOpacity: false}) || e.closest('.visually-hidden, .town-labels, .btn, .product, button[aria-pressed="true"], svg')) continue; const r = document.createRange(); r.selectNodeContents(t); for (const q of r.getClientRects()) if (q.width > 4 && q.top < innerHeight && q.bottom > 60) out.push([q.left, q.top, q.right, q.bottom, getComputedStyle(e).color, parseFloat(getComputedStyle(e).fontSize), t.data.trim().slice(0, 26)]); } return out; }""", n)
                pg.add_style_tag(content='.probe [data-station] *:not(.hero__pad){color:transparent!important;text-shadow:none!important}.probe .stars,.probe .colour,.probe .said,.probe .btn,.probe .nameplate::before,.probe .nameplate::after,.probe .wipe,.probe .town-labels{visibility:hidden!important}'); pg.evaluate("document.documentElement.classList.add('probe')"); pg.wait_for_timeout(250)
                a = np.asarray(Image.open(io.BytesIO(pg.screenshot())).convert('RGB')); L = lum(a); pg.evaluate("document.documentElement.classList.remove('probe')")
                for l, t, r, bt, col, fs, txt in T:
                    c = [float(v) for v in re.findall(r'[\d.]+', col)]; al = c[3] if len(c) > 3 else 1; box = L[max(0, int(t)):int(bt), max(0, int(l)):int(r)]
                    if box.size == 0: continue
                    bg = float(np.percentile(box, 98)); srgb = (bg * 12.92 if bg <= .0031308 else 1.055 * bg ** (1 / 2.4) - .055) * 255; fg = lum(np.array([[v * al + srgb * (1 - al) for v in c[:3]]]))[0]; k = (max(fg, bg) + .05) / (min(fg, bg) + .05); need = 3 if fs >= 24 else 4.5
                    worst.append((k / need, round(k, 1), f'{n} {at}', txt, round(fs)))
            worst.sort(); print(f'{W}x{H}: lowest', [w[1:] for w in worst[:6]], '| below target:', sum(w[0] < 1 for w in worst), 'of', len(worst)); b.close()
finally: sv.terminate()
