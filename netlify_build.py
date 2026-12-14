"""Build the same HTML as the published Worker, excluding all server code."""
import json, shutil, subprocess, sys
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
(out/'index.html').write_text(page)
shutil.copy('_headers', out/'_headers')
