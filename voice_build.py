"""Package only public prompts and example answers, never account data.

Source clips are synthesized offline with Kokoro v1.0, af_heart (interviewer)
and am_michael (candidate). The web build needs only the Python standard library.
Each text + voice pair determines its own key, so an edited question can never
silently play the audio of the previous question.
"""
import base64
from hashlib import sha256
import json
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


def public_clips():
    def read(name):
        return json.loads((ROOT / 'data' / (name + '.json')).read_text(encoding='utf-8'))
    return voice_index(read('english'), [q for part in ('01', '11', '21') for q in read('workbook/' + part)])


def publish_audio(directory):
    # Unpack to individually cacheable URLs. No audio is loaded with the home page.
    directory.mkdir(exist_ok=True, parents=True)
    expected = set(public_clips().values())
    found = set()
    for pack in sorted(VOICE.glob('*.json')):
        for key, (digest, encoded) in json.loads(pack.read_text()).items():
            if key not in expected or key in found:
                raise ValueError('Stale or duplicate voice clip ' + key)
            raw = base64.b64decode(encoded, validate=True)
            if len(raw) < 1800 or not raw.startswith(b'ID3') or sha256(raw).hexdigest() != digest:
                raise ValueError('Invalid MP3 ' + key)
            (directory / (key + '.mp3')).write_bytes(raw)
            found.add(key)
    if expected != found:
        raise ValueError(f'Missing {len(expected - found)} AI voice clips')
    print('Verified interview audio:', len(found), 'MP3 files')
