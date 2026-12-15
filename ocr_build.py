"""Package pinned Tesseract.js LSTM workers and tessdata_fast for same-origin use.

Run after netlify_build.py creates dist/. Set JOBWIN_OCR_CACHE to a writable
directory to reuse verified downloads on subsequent or offline builds.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import gzip
import hashlib
import os
import subprocess
import tarfile
import tempfile


NPM = 'https://registry.npmjs.org/'
DATA = 'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0/'
# Pin both the expected lengths and SHA-256 digests before reading any archive.
ASSETS = [
    (NPM + 'tesseract.js/-/tesseract.js-7.0.0.tgz', 616435,
     '9a93bf51c3387f945d10a24bf8b3a4bf2e45c7c7161b8242aafbaf9d3c4b606a'),
    (NPM + 'tesseract.js-core/-/tesseract.js-core-7.0.0.tgz', 16935308,
     'ba584355515eaff877552022853c0e71f2cb70466e759d1d6940484929718ee0'),
    (DATA + 'eng.traineddata', 4113088,
     '7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2'),
    (DATA + 'chi_sim.traineddata', 2469156,
     'a5fcb6f0db1e1d6d8522f39db4e848f05984669172e584e8d76b6b3141e1f730'),
    (DATA + 'LICENSE', 11358,
     'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30'),
]


def bundle(cache, out):
    cache.mkdir(parents=True, exist_ok=True)
    out.mkdir(parents=True, exist_ok=True)

    def download(item):
        url, size, digest = item
        path = cache / url.rsplit('/', 1)[-1]
        cached = path.exists()
        data = path.read_bytes() if cached else subprocess.check_output([
            'curl', '--proto', '=https', '-fsSL', '--retry', '2', '--max-time', '90',
            '--max-filesize', str(size), url])
        if len(data) != size or hashlib.sha256(data).hexdigest() != digest:
            raise ValueError('Invalid OCR asset: ' + path.name)
        if not cached:
            path.write_bytes(data)
        return path

    with ThreadPoolExecutor(max_workers=3) as pool:
        worker, core, eng, chi, license_file = pool.map(download, ASSETS)
    # Extract only the named files. No npm install, package scripts or remote
    # code execution during the build. The engine picks one matching SIMD tier.
    with tarfile.open(worker, 'r:gz') as archive:
        for name in ['worker.min.js', 'worker.min.js.LICENSE.txt']:
            (out / name).write_bytes(archive.extractfile('package/dist/' + name).read())
        (out / 'LICENSE-tesseract.js.txt').write_bytes(archive.extractfile('package/LICENSE.md').read())
    with tarfile.open(core, 'r:gz') as archive:
        for variant in ['', 'simd-', 'relaxedsimd-']:
            name = 'tesseract-core-' + variant + 'lstm.wasm.js'
            (out / name).write_bytes(archive.extractfile('package/' + name).read())
        (out / 'LICENSE-core.txt').write_bytes(archive.extractfile('package/LICENSE').read())
    for model in [eng, chi]:
        (out / (model.name + '.gz')).write_bytes(gzip.compress(model.read_bytes(), mtime=0))
    (out / 'LICENSE-tessdata.txt').write_bytes(license_file.read_bytes())
    (out / 'NOTICE.txt').write_text(
        'Tesseract.js 7.0.0 https://github.com/naptha/tesseract.js\n'
        'Tesseract.js-core 7.0.0 https://github.com/naptha/tesseract.js-core\n'
        'tessdata_fast 4.1.0 (chi_sim, eng) https://github.com/tesseract-ocr/tessdata_fast\n'
        'Apache-2.0. See LICENSE-*.txt and worker.min.js.LICENSE.txt in this directory.\n')
    print('Local OCR assets:', sum(p.stat().st_size for p in out.iterdir()), 'bytes')


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        bundle(Path(os.environ.get('JOBWIN_OCR_CACHE') or tmp), Path('dist/data/ocr/7'))
