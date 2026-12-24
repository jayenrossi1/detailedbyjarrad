"""Fold the shaders into the scene, add the director, and shrink the lot into assets/studio.js.
Uses esbuild if it is installed (npm i -g esbuild, or in tools/studio/build); without it the file is just bigger."""
import gzip, json, os, pathlib, re, shutil, subprocess
HERE = pathlib.Path(__file__).resolve().parents[1]; SCENE = HERE / 'scene'; SITE = HERE.parents[1]
def shrink(t):
    t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); out = []
    for l in t.split('\n'):
        l = l.strip()
        if l and not (l.startswith('//') and l != '//LIGHT'): out.append(l)
    return '\n'.join(out) + '\n'
names = {'light': 'light.glsl', 'uteV': 'ute.vert', 'uteF': 'ute.frag', 'glassF': 'glass.frag', 'floorV': 'floor.vert', 'floorF': 'floor.frag', 'quadV': 'quad.vert', 'bgF': 'bg.frag', 'downF': 'down.frag', 'upF': 'up.frag', 'finalF': 'final.frag', 'clothF': 'cloth.frag'}
g = {k: shrink((SCENE / 'glsl' / v).read_text()) for k, v in names.items()}
whole = (SCENE / 'scene.js').read_text().replace('/*SHADERS*/{}', json.dumps(g)) + '\n' + (SCENE / 'stage.js').read_text()
(HERE / 'build').mkdir(exist_ok=True); src = HERE / 'build' / 'studio.src.js'; src.write_text(whole); out = SITE / 'assets' / 'studio.js'
own = HERE / 'build' / 'node_modules' / '.bin' / 'esbuild'; es = os.environ.get('ESBUILD') or shutil.which('esbuild') or (str(own) if own.exists() else None)
if es: subprocess.run([es, str(src), '--minify', '--target=es2018', '--charset=utf8', '--legal-comments=none', '--outfile=' + str(out), '--allow-overwrite', '--log-level=warning'], check=True)
else: out.write_text(whole)
n = out.read_bytes(); print('studio.js', len(n), 'bytes,', len(gzip.compress(n, 9)), 'compressed')
