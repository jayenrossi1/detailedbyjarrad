"""Fold the shaders into the scene so a browser can load it as one script."""
import json, pathlib, re
HERE = pathlib.Path(__file__).resolve().parents[1]; SCENE = HERE / 'scene'
def shrink(t):
    t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); out = []
    for l in t.split('\n'):
        l = l.strip()
        if l and not (l.startswith('//') and l != '//LIGHT'): out.append(l)
    return '\n'.join(out) + '\n'
names = {'light': 'light.glsl', 'uteV': 'ute.vert', 'uteF': 'ute.frag', 'glassF': 'glass.frag', 'floorV': 'floor.vert', 'floorF': 'floor.frag', 'quadV': 'quad.vert', 'bgF': 'bg.frag', 'downF': 'down.frag', 'upF': 'up.frag', 'finalF': 'final.frag', 'clothF': 'cloth.frag'}
def bundle():
    g = {k: shrink((SCENE / 'glsl' / v).read_text()) for k, v in names.items()}
    (HERE / 'build').mkdir(exist_ok=True); (HERE / 'build' / 'scene.js').write_text((SCENE / 'scene.js').read_text().replace('/*SHADERS*/{}', json.dumps(g)))
if __name__ == '__main__': bundle()
