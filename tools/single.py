# Build one self-contained HTML file (all JS, CSS, audio, models, textures inlined), like the museum's single.py.
# usage: python3 tools/single.py  ->  /workspace/wasteland-single/index.html
import base64, json, os, re, subprocess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS = '/workspace/museum-tools'   # has node_modules with esbuild
OUT = '/workspace/wasteland-single'
subprocess.run(['npx', 'esbuild', f'{R}/js/main.js', '--bundle', '--format=esm', '--minify', f'--alias:three={R}/vendor/three.module.js', f'--alias:three/addons={R}/vendor/addons', '--outfile=/tmp/wasteland-bundle.js', '--log-level=warning'], check=True, cwd=TOOLS)
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
html = open(f'{R}/index.html').read()
css = open(f'{R}/style.css').read()
audio = {f[:-4]: 'data:audio/mpeg;base64,' + b64(f'{R}/audio/{f}') for f in sorted(os.listdir(f'{R}/audio')) if f.endswith('.mp3')}
mime = {'.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.hdr': 'application/octet-stream'}
assets = {}
for d in sorted(os.listdir(f'{R}/assets')):
    for f in sorted(os.listdir(f'{R}/assets/{d}')):
        ext = os.path.splitext(f)[1]
        if ext in mime: assets[f'{d}/{f}'] = f'data:{mime[ext]};base64,' + b64(f'{R}/assets/{d}/{f}')
js = open('/tmp/wasteland-bundle.js').read().replace('</script', '<\\/script')
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
html = re.sub(r'<script type="importmap">.*?</script>\n', '', html, flags=re.S)
html = html.replace('<script type="module" src="js/main.js"></script>', '<script>window.__AUDIO=' + json.dumps(audio) + ';window.__ASSETS=' + json.dumps(assets) + ';</script>\n<script type="module">' + js + '</script>')
os.makedirs(OUT, exist_ok=True)
open(f'{OUT}/index.html', 'w').write(html)
print(round(len(html) / 1e6, 1), 'MB ->', f'{OUT}/index.html')
