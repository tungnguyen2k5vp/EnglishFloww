"""Bounded build-time research/import. Candidates remain unpublished until transcript review."""
import concurrent.futures
import hashlib
import json
from pathlib import Path
import subprocess
import time
import urllib.request
import zipfile

ROOT=Path(__file__).resolve().parents[1]
CACHE=ROOT/'.artifacts/upgrade-20261204/human-audio'
CACHE.mkdir(parents=True,exist_ok=True)
AGENT='EnglishFlowContent/2.0 (educational audio import; bounded requests)'

def get(url,path,limit=10_000_000,expected=None):
 if path.exists() and (not expected or hashlib.sha256(path.read_bytes()).hexdigest()==expected):return path.read_bytes()
 for attempt in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':AGENT}),timeout=40) as r:data=r.read(limit+1)
   if len(data)>limit:raise ValueError('Source exceeds limit')
   if expected and hashlib.sha256(data).hexdigest()!=expected:raise ValueError('Source hash mismatch')
   path.parent.mkdir(parents=True,exist_ok=True);temp=path.with_suffix('.part');temp.write_bytes(data);temp.replace(path);return data
  except Exception:
   if attempt==2:raise
   time.sleep(2+attempt*3)

release=json.loads(get('https://api.github.com/repos/ggml-org/whisper.cpp/releases/tags/v1.8.3',CACHE/'whisper-release.json',2_000_000))
asset=next(a for a in release['assets'] if a['name']=='whisper-bin-x64.zip')
digest=asset.get('digest','').removeprefix('sha256:')
if len(digest)!=64:raise ValueError('Official executable SHA-256 is required')
get(asset['browser_download_url'],CACHE/'whisper.zip',30_000_000,digest)
if not list((CACHE/'whisper').rglob('whisper-cli.exe')):
 with zipfile.ZipFile(CACHE/'whisper.zip') as z:
  for f in z.infolist():
   if not (CACHE/'whisper'/f.filename).resolve().is_relative_to((CACHE/'whisper').resolve()):raise ValueError('Unsafe archive')
  z.extractall(CACHE/'whisper')
model=json.loads(get('https://huggingface.co/api/models/ggerganov/whisper.cpp?blobs=true',CACHE/'model-revision.json',3_000_000))
weight=next(s for s in model['siblings'] if s['rfilename']=='ggml-base.en.bin');sha=weight['lfs']['sha256']
get(f"https://huggingface.co/ggerganov/whisper.cpp/resolve/{model['sha']}/ggml-base.en.bin",CACHE/'ggml-base.en.bin',160_000_000,sha)
text_url='https://www.gutenberg.org/files/18442/18442-h/18442-h.htm'
try:get(text_url,CACHE/'baldwin-18442.html',1_000_000)
except Exception as error:print('Text source pending:',error,flush=True)
if not (CACHE/'baldwin-18442.txt').exists():
 repo='GITenberg/Fifty-Famous-Stories-Retold_18442'
 revision=json.loads(get('https://api.github.com/repos/'+repo+'/commits/master',CACHE/'text-mirror-revision.json',1_000_000))['sha']
 mirror='https://raw.githubusercontent.com/'+repo+'/'+revision+'/18442.txt'
 get(mirror,CACHE/'baldwin-18442.txt',1_000_000)
 (CACHE/'text-mirror-source.json').write_text(json.dumps({'canonical':text_url,'mirror':mirror,'revision':revision,'sha256':hashlib.sha256((CACHE/'baldwin-18442.txt').read_bytes()).hexdigest(),'note':'Gutenberg public-domain text mirror; original notice retained; compare selected stories with recorded text.'},indent=2)+'\n',encoding='utf-8')
get('https://archive.org/metadata/fifty_famous_stories_lc_librivox',CACHE/'archive-metadata.json',3_000_000)
book=json.loads((CACHE/'librivox-candidates.json').read_text(encoding='utf-8'))['books'][0]
chosen=[s for s in book['sections'] if s['section_number'] in ['1','2','3','8','10','12','13','14','18','19','20','23','26','27','29','30','31','32','34','35','37','39','40','41','42','43']]

def acquire(section):
 url=section['listen_url'].replace('https://www.archive.org/','https://archive.org/')
 path=CACHE/('story-'+section['section_number']+'.mp3');data=get(url,path,5_000_000)
 return {**section,'sourceUrl':url,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'localCandidate':str(path.relative_to(ROOT)),'status':'pending-transcript-alignment'}

rows=[];errors=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
 futures={pool.submit(acquire,s):s for s in chosen}
 for f in concurrent.futures.as_completed(futures):
  try:row=f.result();rows.append(row);print(row['section_number'],row['title'],'downloaded',flush=True)
  except Exception as e:errors.append({'section':futures[f]['section_number'],'error':str(e)})
manifest={'sourcePage':book['url_librivox'],'textSource':text_url,'originalEdition':book['url_text_source'],'author':'James Baldwin (1841–1925); text published 1896',
 'recording':'Laura Caldwell / LibriVox (public-domain dedication)','scope':'Literary legends; not presented as verified historical reporting.',
 'transcriptionRuntime':{'version':'v1.8.3','sha256':digest,'url':asset['browser_download_url']},'model':{'revision':model['sha'],'sha256':sha},
 'candidates':sorted(rows,key=lambda r:int(r['section_number'])),'errors':errors}
(CACHE/'candidate-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(len(rows),'human recording candidates downloaded;',len(errors),'errors; none published yet.')
