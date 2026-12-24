"""Build the same HTML as the published Worker, excluding all server code."""
import base64, gzip, hashlib, json, re, shutil, subprocess, sys
from pathlib import Path
subprocess.run([sys.executable, 'production/build.py'], check=True)
source = Path('production/worker/index.js').read_text()
assert source.startswith('const page=')
page, end = json.JSONDecoder().raw_decode(source, len('const page='))
assert source[end] == ';' and 'function showLogin' in page and '访问测试版' not in page
out = Path('dist')
if out.exists():
    shutil.rmtree(out)
out.mkdir()
(out/'night').mkdir()
for image in sorted(Path('assets/night').glob('*.webp')):
    data=image.read_bytes()
    name=image.stem+'-'+hashlib.sha256(data).hexdigest()[:12]+'.webp'
    src='url(data:image/webp;base64,'+base64.b64encode(data).decode('ascii')+')'
    assert page.count(src)==1, image
    page=page.replace(src,'url(/night/'+name+')')
    (out/'night'/name).write_bytes(data)

# Split the offline catalog into immutable images. Only visible job cards
# need to download the artwork, and identical logos share a single URL.
(out/'logos').mkdir()
tag = '<script type="application/json" id="data-employerLogos">'
start = page.index(tag) + len(tag)
end = page.index('</script>', start)
logos = json.loads(page[start:end])
for mark in logos:
    mime, payload = mark['icon'].split(',', 1)
    image = base64.b64decode(payload, validate=True)
    ext = {'data:image/png;base64': '.png', 'data:image/webp;base64': '.webp'}[mime]
    path = 'logos/' + hashlib.sha256(image).hexdigest()[:20] + ext
    (out/path).write_bytes(image)
    mark['icon'] = '/' + path
catalog = json.dumps(logos, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
page = page[:start] + catalog + page[end:]

# Load one public recruitment table on demand. The single-file preview stays offline.
(out/'data/civil').mkdir(parents=True)
for batch in json.loads(Path('data/civil/index.json').read_text()):
    if 'listings' in batch:
        continue
    key=batch['key']
    name=key+'-'+batch['digest']+'.json'
    pattern=f'<script type="text/plain" id="civil-{key}">([A-Za-z0-9+/=]+)</script>'
    match=re.search(pattern,page)
    assert match, key
    (out/'data/civil'/name).write_bytes(gzip.decompress(base64.b64decode(match[1])))
    page=page[:match.start()]+f'<script type="text/plain" id="civil-{key}" data-file="{name}"></script>'+page[match.end():]
(out/'index.html').write_text(page)

def portfolio_view(html):
    """Reuse the shipped UI and job data, with a read-only entry point."""
    # No account bootstrap, preferences, or visitor-controlled navigation.
    head, script = html.rsplit('<script>', 1)
    start = head.index('<script>')
    end = head.index('</script>', start) + len('</script>')
    head = head[:start] + """<style>
    :root[data-paused] *, :root[data-paused] *::before, :root[data-paused] *::after {
      animation-play-state: paused !important;
    }
    </style>""" + head[end:]
    head = head.replace('<body>', '<body inert>')
    start = script.index('installLanguage();')
    end = script.index('function renderNode(', start)
    script = script[:start] + Path('production/portfolio.js').read_text() + '\n' + script[end:]
    script = script.replace('window.localStorage', 'previewPreferences')
    script = script.replace('window.addEventListener("hashchange", () => navigate());', '')
    script = script.replace('startAccount();', 'startPortfolio();')
    assert 'startPortfolio();' in script and 'showLogin(' not in script.split('function navigate(')[0]
    # These three views never open the PDF reader, translation worker or
    # interview audio. Keep the bundled dictionary marker for loadContent().
    for name in ('pdf-library', 'pdf-worker', 'pdf-tables', 'resume-worker', 'resume-packs',
                 'data-voices', 'data-bank-voices', 'content-study', 'content-civil'):
        start = head.index('>', head.index(f'id="{name}"')) + 1
        end = head.index('</script>', start)
        head = head[:start] + '{}' + head[end:]
    return head + '<script>' + script

(out/'portfolio').mkdir()
(out/'portfolio/index.html').write_text(portfolio_view(page))
shutil.copy('_headers', out/'_headers')
from voice_build import publish_audio
publish_audio(out/'data/voice')

# Serve the public translation assets as ordinary static files. No user text
# reaches this step, and the files never enter the HTML or a server function.
if '--language-packs' in sys.argv:
    from concurrent.futures import ThreadPoolExecutor
    import hashlib, os
    models = json.loads(Path('vendor/bergamot/models.json').read_text())
    folder = out/'data/resume'
    folder.mkdir()
    def bundle_pack(item):
        name, info = item
        url = info['url']
        if not re.fullmatch(r'https://firefox-settings-attachments\.cdn\.mozilla\.net/main-workspace/translations-(models|wasm)/[-a-z0-9.]+', url):
            raise ValueError(name)
        local = os.getenv('JOBWIN_MODEL_DIR')
        data = (Path(local)/name).read_bytes() if local else subprocess.check_output(
            ['curl', '-fsS', '--retry', '2', '--max-time', '90', '--max-filesize', str(info['size']), url])
        if len(data) != info['size'] or hashlib.sha256(data).hexdigest() != info['hash']:
            raise ValueError('Invalid translation file ' + name)
        dest = folder/(info['hash']+'.pack')
        dest.write_bytes(gzip.compress(data, compresslevel=6, mtime=0))
        return dest.stat().st_size
    with ThreadPoolExecutor(max_workers=3) as pool:
        print('Compressed language packs:', sum(pool.map(bundle_pack, models.items())), 'bytes')
    subprocess.run([sys.executable, 'ocr_build.py'], check=True)
