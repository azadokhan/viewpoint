#!/usr/bin/env python3
"""Puts the whole game into one file: play/VIEWPOINT.html

    python3 build.py          readable code, works with only Python
    python3 build.py --small  smaller file, needs Node and esbuild (npm install esbuild)
"""
import hashlib, os, re, subprocess, sys

G = os.path.dirname(os.path.abspath(__file__))
SMALL = '--small' in sys.argv
OUT = os.path.join(G, 'play', 'VIEWPOINT.html')
JS = os.path.join(G, '.min' if SMALL else 'js')


def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def esc(c):
    return c.replace('</script', '<\\/script').replace('<!--', '<\\!--')


if SMALL:
    print(subprocess.run(['node', os.path.join(G, 'min.js'), JS], capture_output=True, text=True, check=True).stdout.strip())

s = read(G, 'index.html')
assert s.count('<!--TITLE-->') == 1
s = s.replace('<!--TITLE-->', read(G, 'title.html'))
stamp = hashlib.sha1(''.join(read(G, 'js', f) for f in sorted(os.listdir(os.path.join(G, 'js'))) if f.endswith('.js')).encode()).hexdigest()[:12]
sys.path.insert(0, os.path.join(G, 'vendor'))
from lazy import lazy  # noqa: E402  three small changes, see there
three = lazy(read(G, 'vendor', 'three-0.149.0.min.js'))
s, n = re.subn(r'<script src="https://cdn\.jsdelivr\.net/npm/three@0\.149\.0/build/three\.min\.js"></script>', lambda m: '<script>' + esc(three) + '\n</script>', s)
assert n == 1
s, k = re.subn(r'<script src="(js/[^"]+)"></script>', lambda m: '<script>/* ' + m.group(1) + ' */\n' + esc(read(JS, os.path.basename(m.group(1)))) + '\n</script>', s)
assert 'src="js/' not in s
s = s.replace('<script>', '<script>window.VP_BUILD = "' + stamp + '";</script>\n<script>', 1)
if not s.lstrip().lower().startswith('<!doctype'):
    s = '<!DOCTYPE html>\n' + s
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w', encoding='utf-8') as f:
    f.write(s)
print(OUT, len(s.encode()) // 1024, 'KB', k, 'game scripts')
