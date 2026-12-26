import re, os
G = '/home/claude/snap'
OUT = '/home/claude/Snapline.html'
s = open(os.path.join(G, 'index.html'), encoding='utf-8').read()
assert s.count('<!--TITLE-->') == 1; s = s.replace('<!--TITLE-->', open(os.path.join(G, 'title.html'), encoding='utf-8').read())
import subprocess
SM = os.environ.get('RAW') is None
if SM: r = subprocess.run(['node', '/tmp/esb/min.js'], capture_output=True, text=True); assert r.returncode == 0, r.stderr; print(r.stdout.strip())
def esc(c): return c.replace('</script', '<\\/script').replace('<!--', '<\\!--')
def inline(m):
    src = m.group(1); return '<script>/* ' + src + ' */\n' + esc(open(os.path.join('/home/claude/min' if SM else G + '/js', os.path.basename(src)), encoding='utf-8').read()) + '\n</script>'
three = open('/tmp/three149/node_modules/three/build/three.min.js', encoding='utf-8').read()
s, n = re.subn(r'<script src="https://cdn\.jsdelivr\.net/npm/three@0\.149\.0/build/three\.min\.js"></script>', lambda m: '<script>' + esc(three) + '\n</script>', s); assert n == 1
out, k = re.subn(r'<script src="(js/[^"]+)"></script>', inline, s)
assert 'src="js/' not in out
if not out.lstrip().lower().startswith('<!doctype'): out = '<!DOCTYPE html>\n' + out
open(OUT, 'w', encoding='utf-8').write(out)
print(OUT, len(out.encode()) // 1024, 'KB', k, 'game scripts')
