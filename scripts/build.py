# Gera um único HTML (jogo + sons) para testar fora do servidor. Uso: npm run build
import base64, json, pathlib, subprocess

root = pathlib.Path(__file__).resolve().parent.parent
out = root / 'dist'
out.mkdir(exist_ok=True)
subprocess.run(['npx', 'esbuild', 'src/main.js', '--bundle', '--format=iife', '--outfile=dist/game.js',
                '--log-level=warning'], cwd=root, check=True)
sounds = {f.stem: base64.b64encode(f.read_bytes()).decode() for f in sorted((root / 'assets/sons').glob('*.mp3'))}
html = (root / 'index.html').read_text(encoding='utf-8')
# se o index mudar de forma, o pacote sairia sem estilo ou sem jogo: melhor parar aqui
for tag in ('<link rel="stylesheet" href="css/style.css">', '<link rel="stylesheet" href="css/telas.css">', '<link rel="stylesheet" href="css/desktop.css">', '<script type="module" src="src/main.js"></script>'):
    if tag not in html:
        raise SystemExit('index.html não tem mais: ' + tag)
css = (root / 'css/style.css').read_text(encoding='utf-8') + (root / 'css/telas.css').read_text(encoding='utf-8') + (root / 'css/desktop.css').read_text(encoding='utf-8')
for name in ('telas', 'desktop'):
    html = html.replace('<link rel="stylesheet" href="css/' + name + '.css">', '')
for font in (root / 'assets/fontes').glob('*.woff2'):
    css = css.replace('url(../assets/fontes/' + font.name + ')', 'url(data:font/woff2;base64,' + base64.b64encode(font.read_bytes()).decode() + ')')
html = html.replace('<link rel="stylesheet" href="css/style.css">', '<style>\n' + css + '</style>')
html = html.replace('<script type="module" src="src/main.js"></script>',
                    '<script>window.SOUND_DATA=' + json.dumps(sounds) + ';</script>\n<script>\n'
                    + (out / 'game.js').read_text(encoding='utf-8') + '</script>')
(out / 'index.html').write_text(html, encoding='utf-8')
