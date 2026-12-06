"""Local candidate transcript alignment; publication still requires bilingual review."""
import concurrent.futures
import json
from pathlib import Path
import subprocess

ROOT=Path(__file__).resolve().parents[1]
CACHE=ROOT/'.artifacts/upgrade-20261204/human-audio'
FFMPEG=Path('D:/ReactJS/VideoStudio/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe')
CLI=next((CACHE/'whisper').rglob('whisper-cli.exe'))
manifest=json.loads((CACHE/'candidate-manifest.json').read_text(encoding='utf-8'))

def transcribe(row):
 number=row['section_number'];out=CACHE/('story-'+number)
 if out.with_suffix('.json').exists():return number,'cached'
 wav=CACHE/('story-'+number+'.wav')
 subprocess.run([str(FFMPEG),'-v','error','-y','-i',str(ROOT/row['localCandidate']),'-ar','16000','-ac','1',str(wav)],check=True,timeout=30)
 result=subprocess.run([str(CLI),'-m',str(CACHE/'ggml-base.en.bin'),'-f',str(wav),'-oj','-otxt','-of',str(out),'-ml','150','-sow','-t','4','-bo','1','-bs','1','-ng','-np'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=600)
 if result.returncode:raise RuntimeError(result.stderr.decode(errors='replace')[-1500:])
 return number,'transcribed'

errors=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
 futures={pool.submit(transcribe,row):row for row in manifest['candidates']}
 for future in concurrent.futures.as_completed(futures):
  try:print(*future.result(),flush=True)
  except Exception as error:errors.append({'section':futures[future]['section_number'],'error':str(error)});print('ERROR',errors[-1],flush=True)
(CACHE/'transcription-errors.json').write_text(json.dumps(errors,indent=2)+'\n',encoding='utf-8')
print('Candidate alignment finished. Do not relabel ASR output as manually reviewed transcripts.')
