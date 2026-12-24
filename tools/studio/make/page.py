"""Look at the real page with the studio drawn by hand, frame by frame.
usage: page.py out.png W H 'hero:0,dirt:.5,...' [cols] [extra json per shot name]"""
import re, sys, json, io, subprocess, time, base64
from playwright.sync_api import sync_playwright
from PIL import Image
import pathlib
PORT = 8191; ROOT = str(pathlib.Path(__file__).resolve().parents[3]); SHOTS = str(pathlib.Path(__file__).resolve().parents[1] / 'build')
def serve():
    p = subprocess.Popen(['python3', '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(0.8); return p
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run']
def open_page(p, W, H, q='?studio=manual', dpr=1, touch=False, **kw):
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=dpr, has_touch=touch, is_mobile=touch, **kw); pg = c.new_page(); pg.logs = []
    pg.on('console', lambda m: pg.logs.append(m.text)); pg.on('pageerror', lambda e: pg.logs.append('ERR ' + str(e)))
    pg.goto(f'http://127.0.0.1:{PORT}/index.html{q}'); return b, pg
def ready(pg):
    pg.wait_for_function('window.DBJ', timeout=20000); pg.evaluate('DBJ.ready.then(() => 1)'); pg.evaluate('DBJ.print()'); pg.wait_for_timeout(200)
def shot(pg, name, at, extra=None):
    """scroll to a station, draw it, photograph the window"""
    pg.evaluate("""([n, at]) => { document.documentElement.style.scrollBehavior = 'auto'; DBJ.layout(); const s = DBJ.state().stops.filter(q => q.name === n)[0]; window.scrollTo(0, s.a + at * (s.z - s.a)); }""", [name, at]); pg.wait_for_timeout(120)
    e = pg.evaluate('([n, at, x]) => DBJ.still(n, at, x)', [name, at, extra or {}]); pg.wait_for_timeout(2600 if name == 'hero' else 350); return Image.open(io.BytesIO(pg.screenshot())).convert('RGB'), e
if __name__ == '__main__':
    out, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); want = [w.split(':') for w in sys.argv[4].split(',')]; cols = int(sys.argv[5]) if len(sys.argv) > 5 else 2; ex = json.loads(sys.argv[6]) if len(sys.argv) > 6 else {}
    sv = serve(); ims = []
    try:
        with sync_playwright() as p:
            b, pg = open_page(p, W, H); ready(pg)
            for n, a in want:
                try: im, e = shot(pg, n, float(a), ex.get(n)); ims.append(im); print(n, a, 'gl', e)
                except Exception as x: print(n, a, 'FAILED', str(x)[:1500])
            for l in pg.logs: 
                if 'GL Driver' not in l: print('log', l[:500])
            b.close()
    finally: sv.terminate()
    rows = (len(ims) + cols - 1) // cols; S = Image.new('RGB', (W * cols + 8 * (cols - 1), H * rows + 8 * (rows - 1)), (60, 60, 60))
    for i, im in enumerate(ims): S.paste(im, ((i % cols) * (W + 8), (i // cols) * (H + 8)))
    S.save(out)
