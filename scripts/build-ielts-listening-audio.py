"""Render the original IELTS-format Listening scripts with the local Piper 1.2 models."""
from concurrent.futures import ThreadPoolExecutor
from array import array
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import wave

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.artifacts/upgrade-20261204/tts'
SOURCE = ROOT / 'content/source/ielts-listening.txt'
OUT = ROOT / 'public/content/ielts-audio'
FFMPEG = Path('D:/ReactJS/VideoStudio/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe')
VOICES = {'A': ('en_US-ljspeech-medium', 0), 'B': ('en_GB-vctk-medium', 0), 'C': ('en_GB-vctk-medium', 1)}
RATE = 22050


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def synthesize(parts, temp, model):
    requests = []
    for key, lines in parts.items():
        for i, (voice, text) in enumerate(lines):
            source, speaker = VOICES[voice]
            if source == model:
                output = temp / f'{key}-{i}.wav'
                if output.exists():
                    with wave.open(str(output), 'rb') as clip:
                        if len(clip.readframes(clip.getnframes())) == clip.getnframes() * 2:
                            continue
                item = {'text': text, 'output_file': str(output)}
                if model.startswith('en_GB'):
                    item['speaker_id'] = speaker
                requests.append(item)
    if not requests:
        return
    spoken = '\n'.join(json.dumps(item, ensure_ascii=False) for item in requests) + '\n'
    subprocess.run([str(CACHE / 'piper/piper.exe'), '--model', str(CACHE / f'{model}.onnx'), '--json-input',
                    '--length_scale', '1.23', '--sentence_silence', '0.38', '--quiet'],
                   input=spoken.encode('utf-8'), cwd=temp, check=True, timeout=480, stdout=subprocess.DEVNULL)


def main():
    assert digest(CACHE / 'en_GB-vctk-medium.onnx') == '4e9fc85ab9009385319fc6bae7f55577f8a2d7ee77fd9159a5500eb6531f41e6'
    assert digest(CACHE / 'en_GB-vctk-medium.onnx.json') == '7f85e6391ed0f7f46e4abd19345929a16be931a0c9945086f96692dce2087fa8'
    scripts = SOURCE.read_text(encoding='utf-8-sig').split('# Paper ')[1:]
    assert len(scripts) == 2
    parts = {}
    for paper, script in enumerate(scripts, 1):
        sections = script.split('## Part ')[1:]
        assert len(sections) == 4
        for part, section in enumerate(sections, 1):
            header, text = section.split('\n', 1)
            assert header.startswith(str(part) + ' · ')
            dialogue = [tuple(line.split(': ', 1)) for line in text.split('\n--\n')[0].strip().splitlines()]
            assert all(voice in VOICES and spoken for voice, spoken in dialogue)
            assert (len({voice for voice, _ in dialogue}) == 2) == (part in (1, 3))
            title = header.split(' · ', 1)[1]
            start = (part - 1) * 10 + 1
            intro = f'Part {part}. {title}. You will hear the recording once in test conditions. You now have time to read questions {start} to {start + 9}.'
            outro = f'That is the end of part {part}. You now have time to check your answers.'
            parts[f'listening-full-{paper}-part-{part}'] = [('A', intro), *dialogue, ('A', outro)]

    metadata = {}
    OUT.mkdir(exist_ok=True)
    # Keep verified PCM inside the private cache so encoding can be retried independently.
    configuration = {'rate': RATE, 'voices': VOICES, 'parts': parts, 'lengthScale': 1.23, 'sentenceSilence': 0.38}
    temp = CACHE / ('ielts-' + sha256(json.dumps(configuration).encode()).hexdigest()[:16])
    temp.mkdir(exist_ok=True)
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(lambda model: synthesize(parts, temp, model), {model for model, _ in VOICES.values()}))
    for key, lines in parts.items():
        combined = temp / f'{key}.wav'
        with wave.open(str(combined), 'wb') as wav:
            wav.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
            for i in range(len(lines)):
                clip = temp / f'{key}-{i}.wav'
                with wave.open(str(clip), 'rb') as audio:
                    assert (audio.getnchannels(), audio.getsampwidth(), audio.getframerate()) == (1, 2, RATE)
                    assert audio.getnframes() > RATE // 2
                    samples = array('h', audio.readframes(audio.getnframes()))
                    peak = max(abs(min(samples)), max(samples))
                    assert peak > 0
                    wav.writeframes(array('h', (int(sample * 24000 / peak) for sample in samples)).tobytes())
                if i in (0, len(lines) - 1):
                    wav.writeframes(bytes(RATE * 2 * (45 if i == 0 else 35)))
            seconds = round(wav.getnframes() / RATE, 2)
        assert 210 <= seconds <= 450, (key, seconds)
        path = f'/content/ielts-audio/{key}.mp3'
        mp3 = temp / f'{key}.mp3'
        subprocess.run([str(FFMPEG), '-v', 'error', '-y', '-i', str(combined),
                        '-c:a', 'libmp3lame', '-b:a', '48k', str(mp3)], check=True, timeout=60)
        metadata[key] = {'path': path, 'seconds': seconds, 'sha256': digest(mp3)}
        print(f'{key}: {seconds:.2f}s', flush=True)
    for key in parts:
        (temp / f'{key}.mp3').replace(OUT / f'{key}.mp3')
    (SOURCE.parent / 'ielts-listening-audio.json').write_text(json.dumps({'sourceSha256': digest(SOURCE), 'sections': metadata}, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
