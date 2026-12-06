"""Download pinned build-time Piper runtime/voice; never add the model to the APK."""
import hashlib
import json
from pathlib import Path
import time
import urllib.request
import zipfile

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'.artifacts/upgrade-20261204/tts'
VOICE_REV='b145f2ac26522d6a2ccde0164b7b0e48b1e3199c'

def download(url,path,limit,expected=None,algorithm='sha256'):
    path.parent.mkdir(parents=True,exist_ok=True)
    if path.exists() and (not expected or hashlib.new(algorithm,path.read_bytes()).hexdigest()==expected):return
    for attempt in range(3):
        temp=path.with_suffix('.part')
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'EnglishFlowContent/2.0'}),timeout=45) as response,temp.open('wb') as target:
                size=0
                while chunk:=response.read(1024*1024):
                    size+=len(chunk)
                    if size>limit:raise ValueError('Source exceeds size limit')
                    target.write(chunk)
            if expected and hashlib.new(algorithm,temp.read_bytes()).hexdigest()!=expected:raise ValueError('Source checksum mismatch')
            temp.replace(path);return
        except Exception:
            temp.unlink(missing_ok=True)
            if attempt==2:raise
            time.sleep(2+attempt*3)

runtime='https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_windows_amd64.zip'
download(runtime,OUT/'piper.zip',40_000_000,'f3c58906402b24f3a96d92145f58acba6d86c9b5db896d207f78dc80811efcea')
if not (OUT/'piper/piper.exe').exists():
    with zipfile.ZipFile(OUT/'piper.zip') as z:
        for item in z.infolist():
            resolved=(OUT/item.filename).resolve()
            if not resolved.is_relative_to(OUT.resolve()) or item.file_size>100_000_000:raise ValueError('Unsafe runtime archive')
        z.extractall(OUT)
base=f'https://huggingface.co/rhasspy/piper-voices/resolve/{VOICE_REV}/en/en_US/ljspeech/medium/'
download(base+'en_US-ljspeech-medium.onnx',OUT/'en_US-ljspeech-medium.onnx',70_000_000,'109d552e9dd78d92d1169a7edd6de38d','md5')
download(base+'en_US-ljspeech-medium.onnx.json',OUT/'en_US-ljspeech-medium.onnx.json',20000,'0668112b8b3ac5bb4b12c2b1a366776a','md5')
download(base+'MODEL_CARD',OUT/'MODEL_CARD',20000)
download('https://raw.githubusercontent.com/rhasspy/piper/38917ff/LICENSE.md',OUT/'PIPER-LICENSE.md',30000)
manifest={'runtime':runtime,'runtimeVersion':'2023.11.14-2','voiceRevision':VOICE_REV,
 'voiceSource':base,'dataset':'https://keithito.com/LJ-Speech-Dataset/',
 'datasetLicense':'Public domain','voiceRepositoryLicense':'MIT',
 'usage':'Build-time speech synthesis only. Audio is labelled synthetic. Runtime and weights are not shipped in the app.',
 'files':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in OUT.iterdir() if p.is_file() and p.suffix!='.json'}}
(ROOT/'content/source/audio-build-sources.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
print('Prepared verified Piper runtime and public-domain-dataset voice for local synthetic lesson audio.')
