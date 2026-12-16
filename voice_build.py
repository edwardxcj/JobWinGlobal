"""Package only public prompts and example answers, never account data.

Source clips are synthesized offline with Kokoro v1.0, af_heart (interviewer)
and am_michael (candidate). The build only needs Node and the Python standard library.
Each text + voice pair determines its own key, so an edited question can never
silently play the audio of the previous question.
"""
import base64
from hashlib import sha256
import json
import subprocess
from zipfile import ZipFile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VOICE = ROOT / 'data' / 'voice'


def clip_key(text, voice):
    return sha256((voice + '|' + text).encode('utf-8')).hexdigest()[:16]


def voice_index(english, workbook):
    clips = {}

    def add(text, answer=False):
        voice = 'am_michael' if answer else 'af_heart'
        clips[text] = clip_key(text, voice)

    for item in english:
        add(item['expression'])
        add(item['example'], True)
    for item in workbook:
        add(item['en'])
        add(item['sampleEn'], True)
        for variant in item['variants']:
            add(variant[0])
        add(item['follow'][0])
        add(item['follow'][2], True)
    return clips


def bank_clips():
    rows = json.loads(subprocess.check_output(['node', 'scripts/foreign-speech.mjs'], cwd=ROOT))
    return {text: clip_key(text, voice) for text, voice in rows}


def public_clips():
    def read(name):
        return json.loads((ROOT / 'data' / (name + '.json')).read_text(encoding='utf-8'))
    clips = voice_index(read('english'), [q for part in ('01', '11', '21') for q in read('workbook/' + part)])
    for text, key in bank_clips().items():
        if clips.setdefault(text, key) != key:
            raise ValueError('Voice mismatch for a shared interview clip')
    if len(set(clips.values())) != len(clips):
        raise ValueError('Duplicate audio key')
    return clips


def bank_audio():
    # All paths are derived from validated content IDs, never ZIP paths.
    for archive in sorted(VOICE.glob('bank-*.zip')):
        with ZipFile(archive) as pack:
            for item in pack.infolist():
                key = item.filename[:-4]
                if not item.filename.endswith('.mp3') or item.file_size > 2000000:
                    raise ValueError('Invalid speech archive member')
                yield key, item.comment.decode('ascii'), pack.read(item)



def publish_audio(directory):
    # Unpack to individually cacheable URLs. No audio is loaded with the home page.
    directory.mkdir(exist_ok=True, parents=True)
    expected = set(public_clips().values())
    found = set()
    def write(key, digest, raw):
        if key not in expected or key in found:
            raise ValueError('Stale or duplicate voice clip ' + key)
        if len(raw) < 1800 or not raw.startswith(b'ID3') or sha256(raw).hexdigest() != digest:
            raise ValueError('Invalid MP3 ' + key)
        (directory / (key + '.mp3')).write_bytes(raw)
        found.add(key)

    for pack in sorted(VOICE.glob('en-*.json')):
        for key, (digest, encoded) in json.loads(pack.read_text()).items():
            write(key, digest, base64.b64decode(encoded, validate=True))
    for key, digest, raw in bank_audio():
        write(key, digest, raw)
    if expected != found:
        raise ValueError(f'Missing {len(expected - found)} AI voice clips')
    print('Verified interview audio:', len(found), 'MP3 files')
