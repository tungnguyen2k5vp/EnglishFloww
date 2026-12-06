"""Fetch bounded official LibriVox metadata for coherent human-read stories."""
import json
from pathlib import Path
import urllib.parse
import urllib.request
import time

ROOT=Path(__file__).resolve().parents[1]
CACHE=ROOT/'.artifacts/upgrade-20261204/human-audio'
CACHE.mkdir(parents=True,exist_ok=True)
url='https://librivox.org/api/feed/audiobooks/?'+urllib.parse.urlencode({'title':'Fifty Famous Stories Retold','format':'json','extended':1,'limit':5})
p=CACHE/'librivox-candidates.json'
if not p.exists():
 try:
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'EnglishFlowContent/2.0'}),timeout=25) as response:raw=response.read(2_000_000)
  p.write_bytes(raw)
 except Exception as error:
  print('LibriVox API unavailable:',error,flush=True)
data=json.loads(p.read_text(encoding='utf-8')) if p.exists() else {}
for book in data.get('books',[]):
 print(book['id'],book['title'],book.get('url_text_source'),book.get('url_iarchive'))
 print('Section fields:',list(book.get('sections',[{}])[0]))
 print(json.dumps(book.get('sections',[])[:3],ensure_ascii=False,indent=2))
search='https://archive.org/advancedsearch.php?'+urllib.parse.urlencode({'q':'title:(Fifty Famous Stories Retold) AND collection:librivoxaudio','output':'json','rows':5,'fl[]':'identifier,title'})
with urllib.request.urlopen(urllib.request.Request(search,headers={'User-Agent':'EnglishFlowContent/2.0'}),timeout=35) as response:
 raw=response.read(1_000_000)
(CACHE/'archive-candidates.json').write_bytes(raw)
print(json.dumps(json.loads(raw),ensure_ascii=False,indent=2)[:7000])
print('Research metadata cached. Nothing is published or counted as verified audio by this script.')
