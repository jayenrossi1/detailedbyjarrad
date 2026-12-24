"""Scroll the whole page with the real loop and photograph every half screen."""
from page import *
out, W, H, sc, step = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]); a0 = float(sys.argv[6]) if len(sys.argv) > 6 else 0; a1 = float(sys.argv[7]) if len(sys.argv) > 7 else 1e9; cols = int(sys.argv[8]) if len(sys.argv) > 8 else 8
sv = serve(); ims = []; t = 1000
try:
    with sync_playwright() as p:
        b, pg = open_page(p, W, H); pg.evaluate("document.documentElement.style.scrollBehavior='auto'"); ready(pg); pg.evaluate("DBJ.grab()"); pg.evaluate("DBJ.step(900)"); pg.wait_for_timeout(1200); end = pg.evaluate("document.documentElement.scrollHeight - innerHeight"); y = a0 * H
        while y < min(end + step * H * .5, a1 * H):
            pg.evaluate("y => window.scrollTo(0, y)", min(y, end))
            for i in range(9): t += 90; pg.evaluate("t => DBJ.step(t)", t)
            pg.wait_for_timeout(120); im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB').resize((int(W * sc), int(H * sc)), Image.LANCZOS); ims.append(im); y += step * H
        print(len(ims), 'frames', end / H, 'screens', [l for l in pg.logs if 'GL Driver' not in l][:5]); b.close()
finally: sv.terminate()
w, h = ims[0].size; S = Image.new('RGB', ((w + 4) * cols, (h + 4) * ((len(ims) + cols - 1) // cols)), (60, 60, 60))
for i, im in enumerate(ims): S.paste(im, ((i % cols) * (w + 4), (i // cols) * (h + 4)))
S.save(out)
