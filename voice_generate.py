"""Update public English clips offline. Not run on Netlify.

Install ffmpeg and kokoro-onnx==0.6.1. Run python voice_generate.py MODEL_DIR
with kokoro-v1.0.onnx and voices-v1.0.bin from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
Model: https://huggingface.co/hexgrad/Kokoro-82M (Apache 2.0).
Only new text needs synthesis. No model weights are shipped with the site.
"""
import base64
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess
import sys

from voice_build import clip_key, public_clips, VOICE
from zipfile import ZipFile


def spoken_form(text):
    line = text.strip().replace('60/40', 'sixty forty').replace('¥600', 'six hundred yuan')
    line = line.replace('$99.99', 'ninety nine dollars and ninety nine cents').replace('$100.01', 'one hundred dollars and one cent').replace('$100', 'one hundred dollars')
    line = line.replace('…', '.').replace('’', "'").replace('—', ', ').replace('–', ' to ').replace('e.g.', 'for example')
    acronyms = r'\b(SQL|API|HR|B2B|KPI|RCA|SSO|UI|UX|PR|QA|CV|UAT|IT|CRM|AI|CEO|CFO|URL|FAQ|PDF|ID|UTC|UK|OS|MB|ETA|QR|B2C|CSV|ETL|BI)\b'
    line = re.sub(acronyms, lambda m: ' '.join(m[0]), line)
    for original, spoken in [('3 p.m.', 'three P M'), ('2:30', 'two thirty'),
                             ('600', 'six hundred'), ('85,000', 'eighty five thousand'),
                             ('95,000', 'ninety five thousand'), ('May 12', 'May twelfth'), ('May 9', 'May ninth')]:
        line = line.replace(original, spoken)
    return line if line[-1] in '.!?' else line + '.'


def synthesize(engine, text, key):
    import numpy as np
    voice = next(v for v in ('af_heart', 'am_michael') if clip_key(text, v) == key)
    samples, rate = engine.create(spoken_form(text), voice=voice, speed=0.98, lang='en-us',
                                  sentence_pause=0.23, clause_pause=0.08)
    if not np.all(np.isfinite(samples)) or len(samples) < rate * .25:
        raise ValueError('Invalid audio for ' + key)
    samples = np.pad(samples.astype('float32'), (1920, 4200))
    samples *= .92 / max(.08, np.max(np.abs(samples)))
    data = subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-f', 'f32le', '-ar', str(rate),
                           '-ac', '1', '-i', 'pipe:0', '-map_metadata', '-1', '-codec:a', 'libmp3lame',
                           '-b:a', '48k', '-ar', '24000', '-ac', '1', '-f', 'mp3', 'pipe:1'],
                          input=samples.tobytes(), stdout=subprocess.PIPE, check=True).stdout
    return [sha256(data).hexdigest(), base64.b64encode(data).decode('ascii')]


def generate(model_dir, directory=VOICE):
    expected = public_clips()
    keys = set(expected.values())
    files = sorted(directory.glob('en-*.json'))
    packs = {file: json.loads(file.read_text()) for file in files}
    existing = {key for pack in packs.values() for key in pack}
    archived = {}
    for path in sorted(directory.glob('bank-*.zip')):
        with ZipFile(path) as pack:
            archived[path] = {name[:-4] for name in pack.namelist()}
            existing.update(archived[path])
    new = {}
    if keys - existing:
        from kokoro_onnx import Kokoro
        engine = Kokoro(str(model_dir/'kokoro-v1.0.onnx'), str(model_dir/'voices-v1.0.bin'))
        for text, key in expected.items():
            if key not in existing:
                new[key] = synthesize(engine, text, key)
    # Keep stable packs to avoid rewriting existing audio on each addition.
    number = max((int(p.stem[3:]) for p in files), default=0)
    size = 0
    for key, value in new.items():
        if not size or size + len(value[1]) > 545000:
            number += 1
            part = packs[directory/f'en-{number:03}.json'] = {}
            size = 0
        part[key] = value
        size += len(value[1])
    directory.mkdir(parents=True, exist_ok=True)
    for file, pack in packs.items():
        current = {k: v for k, v in pack.items() if k in keys}
        if file in files and current == pack:
            continue
        if not current:
            file.unlink()
        else:
            file.write_text(json.dumps(current, separators=(',', ':')) + '\n')
    for path, contents in archived.items():
        if not contents - keys:
            continue
        if not contents & keys:
            path.unlink()
            continue
        replacement = path.with_suffix('.tmp')
        with ZipFile(path) as old, ZipFile(replacement, 'w') as revised:
            for item in old.infolist():
                if item.filename[:-4] in keys:
                    revised.writestr(item, old.read(item))
        replacement.replace(path)
    print('New audio clips:', len(new))


if __name__ == '__main__':
    generate(Path(sys.argv[1]))
