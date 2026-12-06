"""Cache primary VOA source pages and expose candidate media; no license inference."""
import argparse
import hashlib
import html
import json
from pathlib import Path
import re
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT=Path(__file__).resolve().parents[1]
CACHE=ROOT/'.artifacts/upgrade-20261204/video-research'
POLICY='https://learningenglish.voanews.com/p/6861.html'
INDEX='https://learningenglish.voanews.com/p/5644.html'

def fetch(url):
    CACHE.mkdir(parents=True,exist_ok=True)
    path=CACHE/(hashlib.sha256(url.encode()).hexdigest()+'.html')
    if path.exists():return path.read_text(encoding='utf-8')
    for attempt in range(3):
        try:
            request=urllib.request.Request(url,headers={'User-Agent':'EnglishFlow educational content provenance research'})
            with urllib.request.urlopen(request,timeout=40) as response:data=response.read().decode('utf-8')
            path.write_text(data,encoding='utf-8')
            return data
        except Exception:
            if attempt==2:raise
            time.sleep(2*(attempt+1))

def inspect(url):
    source=fetch(url)
    title=re.search(r'<title>(.*?)</title>',source,re.S)
    urls=sorted(set(html.unescape(value.replace('\\/','/')) for value in re.findall(r'https?:[^\s<>"\']+',source)))
    heading=re.search(r'<h[234][^>]*>[^\n]{0,200}?Conversation[^\n]{0,200}?</h[234]>',source)
    conversation=source[heading.end():] if heading else (source.split('>Conversation<',1)[-1] if '>Conversation<' in source else '')
    conversation=re.split(r'<h2[^>]*>',conversation,maxsplit=1)[0]
    paragraphs=[re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>','',part))).strip() for match in re.finditer(r'<(?P<tag>p|div)\b[^>]*>(?P<body>.*?)</(?P=tag)>',conversation,re.S) for part in re.split(r'<br\s*/?>',match['body'])]
    result={'url':url,'title':html.unescape(title[1]).strip() if title else '',
        'lessonPages':sorted(set('https://learningenglish.voanews.com'+value if value.startswith('/') else value for value in re.findall(r'href=["\']([^"\']+)["\']',source) if '/a/' in value and 'lesson' in value.lower())),
        'mediaCandidates':[value for value in urls if any(token in value.lower() for token in ('.mp4','.vtt','.srt','.m3u8','youtube.com/embed','/embed/player','/video/'))],
        'conversation':[value for value in paragraphs if re.match(r'^[A-Z][A-Za-z ]{0,20}:',value)],
        'explicitCopyrightCredits':[html.unescape(re.sub('<[^>]+>','',value)).strip() for value in re.findall(r'<[^>]+class="[^"]*copyright[^"]*"[^>]*>(.*?)</[^>]+>',source,re.S) if re.sub('<[^>]+>','',value).strip()],
        'playerContexts':[line.strip()[:2000] for line in source.splitlines() if re.search(r'player|source|mp4|vtt|subtitle',line,re.I) and any(token in line for token in ('data-','var ','src=','<source'))][:35]}
    main_video=re.search(r'<video\b[^>]*>(.*?)</video>',source,re.S)
    block=main_video[1] if main_video else ''
    match=re.search(r'<source src="([^"]+)" type="video/mp4" label="240p"',block)
    if not match:match=re.search(r'<source src="([^"]+)" type="video/mp4" label="(?:270p|360p)"',block)
    if match:result['videoUrl']=html.unescape(match[1])
    return result

def download(candidate):
    number=re.search(r'lesson-(\d+)\b',candidate['url'])[1]
    path=CACHE/('voa-'+number+'.mp4')
    if not path.exists():
        temporary=path.with_suffix('.pending')
        request=urllib.request.Request(candidate['videoUrl'],headers={'User-Agent':'EnglishFlow educational content provenance research'})
        for attempt in range(3):
            try:
                with urllib.request.urlopen(request,timeout=60) as response,temporary.open('wb') as output:
                    while chunk:=response.read(1024*1024):output.write(chunk)
                temporary.replace(path);break
            except Exception:
                if attempt==2:raise
                time.sleep(2*(attempt+1))
    candidate.update(localCandidate=str(path.relative_to(ROOT)),bytes=path.stat().st_size,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    return candidate

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--url');parser.add_argument('--lessons',help='Comma-separated lesson numbers to cache');parser.add_argument('--download',action='store_true');args=parser.parse_args()
    if args.lessons:
        requested={int(value) for value in args.lessons.split(',')}
        urls=[url for url in inspect(INDEX)['lessonPages'] if (match:=re.search(r'lesson-(\d+)\b',url)) and int(match[1]) in requested]
        with ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(inspect,urls))
        assert len(results)==len(requested),'Some lesson URLs were not found'
        if args.download:
            with ThreadPoolExecutor(max_workers=3) as pool:results=list(pool.map(download,results))
        candidate_path=CACHE/'candidate-lessons.json'
        previous=json.loads(candidate_path.read_text(encoding='utf-8')) if candidate_path.exists() else []
        merged={candidate['url']:candidate for candidate in previous}
        merged.update({candidate['url']:candidate for candidate in results})
        candidate_path.write_text(json.dumps(list(merged.values()),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        print(json.dumps([{key:value for key,value in result.items() if key in ('title','url','videoUrl','conversation')} for result in results],ensure_ascii=False,indent=2),flush=True)
    else:
        for url in ([args.url] if args.url else [POLICY,INDEX,'https://learningenglish.voanews.com/a/lets-learn-english-lesson-one/3111026.html']):
            print(json.dumps(inspect(url),ensure_ascii=False,indent=2),flush=True)
