"""Build the same HTML as the published Worker, excluding all server code."""
import base64, gzip, json, re, shutil, subprocess, sys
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
shutil.copy('_headers', out/'_headers')
