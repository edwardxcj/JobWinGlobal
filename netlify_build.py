from pathlib import Path
import re, shutil, subprocess, sys
subprocess.run([sys.executable,'build.py'],check=True)
p=Path('dist')
p.mkdir(exist_ok=True)
s=Path('preview.html').read_text()
s=re.sub('<!-- offline-access -->.*?<!-- end-access -->','<aside style="text-align:center;padding:8px;background:#e8f1ff;color:#22477f">访问测试版 · 记录仅保存在此浏览器，不与正式账号同步</aside>',s,flags=re.S)
s=re.sub('<script [^>]*id="pdf-(library|worker|tables)">.*?</script>','',s,flags=re.S)
assert '127.0.0.1:8765' not in s and 'signin-with-chatgpt' not in s
(p/'index.html').write_text(s)
shutil.copytree('vendor/pdfjs',p/'vendor/pdfjs',dirs_exist_ok=True)
shutil.copy('_headers',p/'_headers')
