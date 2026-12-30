# Gera um único HTML (jogo + sons) para testar fora do servidor. Uso: npm run build
import base64, json, pathlib, subprocess

root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'dist'
out.mkdir(exist_ok=True)
subprocess.run(['npx', 'esbuild', 'src/main.js', '--bundle', '--format=iife', '--outfile=dist/game.js',
                '--log-level=warning'], cwd=root, check=True)
sounds = {f.stem: base64.b64encode(f.read_bytes()).decode() for f in sorted((root / 'assets/sons').glob('*.mp3'))}
html = (root / 'index.html').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="css/style.css">',
                    '<style>\n' + (root / 'css/style.css').read_text(encoding='utf-8') + '</style>')
html = html.replace('<script type="module" src="src/main.js"></script>',
                    '<script>window.SOUND_DATA=' + json.dumps(sounds) + ';</script>\n<script>\n'
                    + (out / 'game.js').read_text(encoding='utf-8') + '</script>')
(out / 'index.html').write_text(html, encoding='utf-8')
