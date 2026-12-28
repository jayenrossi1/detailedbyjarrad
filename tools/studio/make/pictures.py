#!/usr/bin/env python3
"""Take every picture on the site from the 3D scene.

    python3 tools/studio/make/pictures.py            all of them (a few minutes)
    python3 tools/studio/make/pictures.py hero map   only these

Needs Google Chrome, playwright and pillow. Pictures go to img/scene as WebP.
"""
import base64, functools, http.server, io, json, math, pathlib, sys, threading
from PIL import Image
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import bundle
SITE = pathlib.Path(__file__).resolve().parents[3]; OUT = SITE / 'img' / 'scene'
BLACK = [0.006, 0.006, 0.007]
FULL = dict(x0=0, y0=0, x1=1, y1=1)
CLEAN = dict(uLamps=[9, 7, 5, 0]); DIRTY = dict(uDirt=[1, 1, 9, 0])
# one clean stroke along the door and the wing, already wiped when the page opens (metres: forward, left, up, radius)
STROKE = [(-.95 + i * .11, .93, .93 + .10 * math.sin(i * .52) + i * .0085, .19) for i in range(29)] + [(1.35 + i * .10, .72 - i * .035, 1.19, .17) for i in range(9)]
WHITEWALL = dict(uPaint=BLACK, uPaint2=BLACK)

HERO = {
    'wide': (1920, 1080, dict(az=31, el=-1, fov=31, tx=-.15, ty=0, tz=1.42, fw=7.4, fh=4.35, x0=0, y0=.05, x1=1, y1=.745), 32),
    'mid': (1200, 1400, dict(az=26, el=0, fov=38, tx=.15, ty=0, tz=1.6, fw=5.4, fh=4.6, x0=0, y0=.055, x1=1, y1=.53), 27),
}


def shots():
    s = {}
    for k, (w, h, cam, ring) in HERO.items():
        s[f'hero-{k}-dirty'] = dict(size=(w, h), cam=cam, ring=ring, set=DIRTY, wipe=STROKE, q=80, group='hero')
        s[f'hero-{k}-clean'] = dict(size=(w, h), cam=cam, ring=ring, set=CLEAN, q=80, group='hero')
    polish = dict(WHITEWALL, uPolish=[1, 1, 0, 1], uTorch=[1.52, -.14, 1.86, 1.05])
    s['polish-wide'] = dict(size=(2000, 900), cam=dict(az=24, el=25, fov=34, tx=1.52, ty=.05, tz=1.18, fw=2.15, fh=1.36, x0=.40, y0=.06, x1=1, y1=.98), ring=26, rd=3.6, set=polish, q=80, group='work')
    s['polish-tall'] = dict(size=(1000, 1000), cam=dict(az=20, el=29, fov=36, tx=1.55, ty=0, tz=1.2, fw=1.95, fh=1.75, **FULL), ring=22, rd=3.6, set=polish, q=80, group='work')
    s['wash'] = dict(size=(1000, 1000), cam=dict(az=58, el=6, fov=34, tx=.95, ty=.4, tz=.98, fw=2.9, fh=2.5, **FULL), ring=58, rd=3.4, set=dict(uDirt=[1, 1, .75, 1], uSuds=[.25, 1.9, 1, 3.2], uWetF=1.6), q=78, group='work')
    s['beads'] = dict(size=(860, 860), cam=dict(az=30, el=22, fov=30, tx=1.62, ty=.15, tz=1.19, fw=.82, fh=.82, **FULL), ring=29, rd=3.6, set=dict(WHITEWALL, uBeads=[1, .4, 1, 0]), q=52, group='work')
    s['inside'] = dict(size=(1000, 1000), cam=dict(az=68, el=6, fov=30, tx=.16, ty=.35, tz=1.38, fw=1.62, fh=1.5, **FULL), ring=66, rd=3.6, set=dict(uGlow=[.5, 0, 5.0]), q=78, group='work')
    s['print'] = dict(size=(1200, 1300), cloth=dict(print=[0, 0, .90, .05], light=[-.22, .30], uTime=3, uFx=[1.1, .05, .5, 1]), q=78, group='print')
    lights = dict(uLamps=[9, 16, 12, 0], uPool=1.4)
    s['contact-wide'] = dict(size=(1920, 1000), cam=dict(az=4, el=-1, fov=31, tx=0, ty=0, tz=1.35, fw=5.4, fh=4.3, x0=.42, y0=.05, x1=1, y1=.94), ring=2, rd=4, set=lights, q=80, group='contact')
    s['contact-tall'] = dict(size=(1000, 1100), cam=dict(az=4, el=-.5, fov=36, tx=0, ty=0, tz=1.4, fw=4.9, fh=4.6, x0=0, y0=.05, x1=1, y1=.95), ring=2, rd=4, set=lights, q=80, group='contact')
    m = json.loads((SITE / 'tools/studio/assets/map.json').read_text()); T = m['towns']; cx = m['lo'][0] + m['size'][0] / 2; cy = m['lo'][1] + m['size'][1] / 2
    town = [v for t in T for v in (t['x'], t['y'], 0, 0)]
    s['map'] = dict(size=(1200, 1300), cam=dict(az=-90, el=54, fov=30, tx=cx, ty=cy - 4, tz=0, fw=60, fh=114, x0=.0, y0=.02, x1=.94, y1=.98), spots=[(t['x'], t['y']) for t in T], names=[t['n'] for t in T], q=80, group='map',
                    set=dict(uMapK=[1, -1, 900, .42], uMapT=[1, 0, 0, 0], uMapS=[m['lo'][0], m['lo'][1], 1 / m['size'][0], 1 / m['size'][1]], uTown=town, uExt=160, uRingRed=[0, 0, 0], uRingWht=[0, 0, 0], uHaze=[0, 0, 0], floorLamps=0, uLamps=[0, 0, 0, 0], uFx=[1, .055, .5, 1]), empty=True)
    s['ute-top'] = dict(size=(520, 520), cam=dict(az=-152, el=50, fov=26, tx=-.15, ty=0, tz=.7, fw=5.7, fh=5.0, x0=.02, y0=.02, x1=.98, y1=.98), ring=0, set=dict(uLamps=[9, 9, 5, 0], uGlow=[1.4, 0, 0], uRingRed=[0, 0, 0], uRingWht=[0, 0, 0]), cut=True, q=86, group='map')
    return s


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def main(want):
    bundle.bundle(); OUT.mkdir(parents=True, exist_ok=True); srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(SITE))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 640, 'height': 480}); pg.on('pageerror', lambda e: print('page error', e)); pg.goto(f'http://127.0.0.1:{srv.server_port}/tools/studio/make/lab.html'); pg.evaluate('lab.init()')
        def take(o, w, h):
            r = pg.evaluate('([o, w, h]) => lab.shot(o, w, h)', [o, w, h])
            if r['err']: print('gl error', r['err'])
            return Image.open(io.BytesIO(base64.b64decode(r['url'].split(',')[1]))).convert('RGB'), r['spots']
        for name, o in shots().items():
            if want and o['group'] not in want and name not in want: continue
            W, H = o['size']; k = 2 if W * H < 2.4e6 else 1.6; o = json.loads(json.dumps(o)); o.setdefault('set', {})
            if o.get('empty'): o['set']['uMove'] = [0, 0, -400]      # the ute out of the picture
            im, spots = take(o, round(W * k), round(H * k)); im = im.resize((W, H), Image.LANCZOS)
            if o.get('cut'):
                o['set']['cut'] = 1; im, _ = take(o, W * 2, H * 2); o['set']['cut'] = 2; mask, _ = take(o, W * 2, H * 2); im.putalpha(mask.convert('L')); im = im.resize((W, H), Image.LANCZOS); im = im.crop(im.getbbox())
            f = OUT / f'{name}.webp'; im.save(f, quality=o['q'], method=6); print(name, im.size, f.stat().st_size, flush=True)
            if o.get('names'):
                (SITE / '_src' / 'map.json').write_text(json.dumps({'size': [W, H], 'towns': [{'n': n, 'x': round(x * 100, 2), 'y': round(y * 100, 2)} for n, (x, y) in zip(o['names'], spots)]}, indent=1) + '\n')
        b.close()
    srv.shutdown()


if __name__ == '__main__': main(sys.argv[1:])
