"""Reproducible, bounded Commons photo import. Downloaded candidates are NOT published.

python -X utf8 scripts/curate-content.py --fetch
python -X utf8 scripts/curate-content.py --sheets
After visual inspection, record {key: {approved: true, note: ...}} in content/photo-review.json.
python -X utf8 scripts/curate-content.py --build
"""
import argparse
import concurrent.futures
import csv
import hashlib
import html
import io
import json
from pathlib import Path
import re
import shutil
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.artifacts/upgrade-20261204/photos'
SOURCE = ROOT / 'content/source/vocabulary.tsv'
OUT = ROOT / 'public/content'
HOSTS = {'commons.wikimedia.org', 'upload.wikimedia.org', 'thumb.wikimedia.org', 'en.wikipedia.org'}
AGENT = 'EnglishFlowContent/2.0 (https://github.com/tungnguyen2k5vp/EnglishFloww; educational photographs)'


def read(path, default=None):
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else default


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix + '.tmp')
    temp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    temp.replace(path)


def clean(text):
    return html.unescape(re.sub('<[^>]+>', '', text)).strip()


def shards(path):
    result={}
    for source in [path,*sorted(path.parent.glob(path.stem+'-*'+path.suffix))]:
        for key,value in read(source,{}).items():
            if key in result: raise ValueError('Duplicate source review/correction key: '+key)
            result[key]=value
    return result


def fetch(url, limit=12_000_000):
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != 'https' or parsed.hostname not in HOSTS:
        raise ValueError('Unapproved photo host')
    key = hashlib.sha256(url.encode()).hexdigest()
    dest = CACHE / 'http' / key
    if dest.exists():
        return dest.read_bytes()
    for attempt in range(3):
        try:
            request = urllib.request.Request(url, headers={'User-Agent': AGENT})
            with urllib.request.urlopen(request, timeout=35) as response:
                if urllib.parse.urlparse(response.url).hostname not in HOSTS:
                    raise ValueError('Unapproved redirect')
                data = response.read(limit + 1)
                if len(data) > limit:
                    raise ValueError('Photo source exceeds size limit')
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            return data
        except (urllib.error.URLError, TimeoutError) as error:
            if isinstance(error, urllib.error.HTTPError) and error.code not in {429,500,502,503,504}:
                raise
            if attempt == 2:
                raise
            time.sleep(2 + attempt * 3)


def rows():
    data=[]
    for source in [SOURCE,*sorted(SOURCE.parent.glob('vocabulary-*.tsv'))]:
        with source.open(encoding='utf-8',newline='') as stream:
            data.extend({**row,'_batch':'starter' if source==SOURCE else source.stem.removeprefix('vocabulary-')} for row in csv.DictReader(stream,delimiter='\t'))
    for source in sorted(SOURCE.parent.glob('exam-*.json')):
        document=read(source)
        assert document['exam'] in {'TOEIC','IELTS'}
        for pack in document['packs']:
            assert pack['level'] in {'A2','B1','B2'} and len(pack['words'])==50,pack['id']
            assert re.fullmatch('[a-z0-9-]{1,80}',pack['id']) and pack['name'] and pack['stage'] and pack['topic']
            assert len({(w['term'].casefold(),w['pos'],w['meaning'].casefold()) for w in pack['words']})==50,pack['id']
            for word in pack['words']:
                assert re.fullmatch('[a-z0-9-]{1,100}',word['key']) and word['pos'] in {'noun','verb','adjective','adverb'}
                assert all(isinstance(word[k],str) and word[k].strip() for k in ['term','meaning','definition','example','exampleVi'])
                assert 1<=len(word['collocations'])<=5 and all(isinstance(c,str) and c.strip() for c in word['collocations'])
                data.append({**word,'key':document['exam'].lower()+'-'+word['key'],'topic':pack['topic'],'level':word.get('level',pack['level']),'collocations':';'.join(word['collocations']),'photoQuery':'','imageKind':'context','_batch':document['exam'].lower(),'_pack':pack['id'],'_meta':{k:v for k,v in pack.items() if k!='words'}})
    assert len({r['key'] for r in data}) == len(data), 'Duplicate source keys'
    assert all(r['level'] in {'A1','A2','B1','B2'} and r['term'] and r['meaning'] for r in data)
    return data


def acquire(row):
    key = row['key']
    meta = CACHE / (key + '.json')
    review = shards(ROOT / 'content/photo-review.json').get(key, {})
    query = review.get('replaceQuery', row['photoQuery'])
    old = read(meta,{})
    selection={'query':query,'candidate':review.get('candidate',0),'article':review.get('article'),'file':review.get('file'),'limit':review.get('searchLimit',6)}
    if old.get('selection') == selection and (CACHE / (key + '.webp')).exists():
        return key, 'cached'
    params = {'action':'query','format':'json','generator':'search','gsrsearch':'filetype:bitmap ' + query,
              'gsrnamespace':6,'gsrlimit':min(50,review.get('searchLimit',6)),'prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':640}
    selected_file=review.get('file')
    if review.get('article'):
        wiki=json.loads(fetch('https://en.wikipedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','titles':review['article'],'prop':'pageimages','piprop':'name'})))
        selected_file=next(('File:'+p['pageimage'] for p in wiki.get('query',{}).get('pages',{}).values() if p.get('pageimage')),None)
        if not selected_file: raise ValueError('No lead image for selected article')
    if selected_file:
        params={k:v for k,v in params.items() if k not in {'generator','gsrsearch','gsrnamespace','gsrlimit'}}
        params['titles']=selected_file
    raw = json.loads(fetch('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(params)))
    pages = sorted(raw.get('query', {}).get('pages', {}).values(), key=lambda p:p.get('index',99))
    candidates = []
    for page in pages:
        info = page.get('imageinfo', [{}])[0]
        ext = info.get('extmetadata', {})
        val = lambda k: clean(ext.get(k, {}).get('value',''))
        if re.search(r'AI.generated|Generative AI|Stable Diffusion|Midjourney|DALL.E',str(ext),re.I):
            continue
        license_name = val('LicenseShortName')
        if not (license_name in {'CC0','Public domain'} or re.fullmatch(r'CC BY(?:-SA)? [1-4]\.0', license_name)):
            continue
        if info.get('mime') not in {'image/jpeg','image/png','image/webp'} or min(info.get('width',0),info.get('height',0)) < 320:
            continue
        if re.search(r'\b(icon|diagram|logo|illustration|painting|sketch|sketchup|AI-generated)\b', page['title'], re.I):
            continue
        license_url=val('LicenseUrl') or (info.get('descriptionurl','')+'#Licensing' if license_name=='Public domain' else '')
        if not val('Artist') or not license_url:
            continue
        candidates.append({'title':page['title'],'sourcePage':info['descriptionurl'],'sourceUrl':info['url'],
            'downloadUrl':info.get('thumburl',info['url']), 'creator':val('Artist'),'license':license_name,
            'licenseUrl':license_url,'description':val('ImageDescription'), 'restrictions':val('Restrictions'),
            'originalWidth':info['width'],'originalHeight':info['height']})
    if not candidates:
        raise ValueError('No reusable photographic candidate: ' + query)
    chosen = dict(candidates[min(review.get('candidate',0),len(candidates)-1)])
    image = Image.open(io.BytesIO(fetch(chosen['downloadUrl'])))
    image = ImageOps.exif_transpose(image).convert('RGB')
    image.thumbnail((640,640), Image.Resampling.LANCZOS)
    dest = CACHE / (key + '.webp')
    image.save(dest, 'WEBP', quality=80, method=6)
    chosen.update({'id':'photo-' + key,'path':('/photos/' if row['_batch']=='starter' else '/optional-media/photos/')+ key + '.webp','batch':row['_batch'],'width':image.width,'height':image.height,
        'bytes':dest.stat().st_size,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),
        'retrievedAt':datetime.now(timezone.utc).isoformat(),'redistribution':True,'caching':True,
        'changes':'EXIF orientation applied; resized to fit 640×640; converted to WebP quality 80; metadata removed.',
        'query':query,'selection':selection,'candidateIndex':review.get('candidate',0),'candidates':candidates,'review':'pending'})
    write(meta, chosen)
    return key, 'downloaded'


def sheets(data):
    folder = CACHE / 'sheets'
    folder.mkdir(parents=True, exist_ok=True)
    font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf',16)
    small = ImageFont.truetype('C:/Windows/Fonts/arial.ttf',12)
    present = [r for r in data if (CACHE / (r['key'] + '.webp')).exists()]
    for start in range(0,len(present),12):
        page = Image.new('RGB',(1500,1440),'white')
        draw = ImageDraw.Draw(page)
        for i,r in enumerate(present[start:start+12]):
            x,y=(i%4)*375,(i//4)*480
            thumb = ImageOps.contain(Image.open(CACHE/(r['key']+'.webp')),(355,285))
            page.paste(thumb,(x+(375-thumb.width)//2,y))
            meta = read(CACHE/(r['key']+'.json'))
            lines = [r['key'],r['term']+' · '+r['pos'],r['meaning'],r['example'],meta['title'],meta['creator']+' · '+meta['license']]
            pos=y+290
            for line in lines:
                words=line.split(); current=''
                for word in words:
                    if draw.textlength(current+' '+word,font=small)>350:
                        draw.text((x+10,pos),current,font=small,fill='black'); pos+=15; current=word
                    else: current=(current+' '+word).strip()
                draw.text((x+10,pos),current,font=font if line==lines[0] else small,fill='black'); pos+=20
        page.save(folder / ('review-%03d.jpg' % (start//12+1)), quality=88)
    print('Contact sheets:',len(present),'candidates; never count as visually reviewed automatically.')


def build(data):
    reviews = shards(ROOT/'content/photo-review.json')
    ipa_corrections=shards(ROOT/'content/source/ipa-corrections.json')
    pos_alias={'danh từ':'noun','động từ':'verb','tính từ':'adjective','N':'noun','V':'verb','A':'adjective'}
    prior=read(OUT/'learning-catalog.json',{})
    sense_key=lambda w:(w['term'].lower(),pos_alias.get(w['pos'],w['pos']),w['meaning'].lower())
    published={sense_key(w):w['id'] for w in prior.get('words',[])}
    baseline=subprocess.run(['node','--input-type=module','-e',"import {words} from './src/data.ts';console.log(JSON.stringify(words.filter(w=>!w.id.startsWith('ef2-'))));"],cwd=ROOT,capture_output=True,text=True,encoding='utf-8',check=True)
    legacy={sense_key(w):w['id'] for w in json.loads(baseline.stdout)}
    aliases={}
    by_sense={};memberships={};pack_meta={};problems=[]
    words, assets, packs = [], [], []
    dictionary = {}
    for row in data:
        key = row['key']; review = reviews.get(key,{})
        photo=None
        if review.get('approved'):
            photo=read(CACHE/(key+'.json'))
            if not photo or not review.get('note'): raise ValueError('Photo review must include evidence: '+key)
            if review.get('sha256')!=photo['sha256']: raise ValueError('Photo changed since visual review: '+key)
            photo['review']={'kind':'visual','note':review['note'],'reviewedOn':'2026-12-04'}
            photo.pop('candidates',None)
            source=CACHE/(key+'.webp'); assert hashlib.sha256(source.read_bytes()).hexdigest()==photo['sha256']
            dest=ROOT/'public'/photo['path'].lstrip('/'); dest.parent.mkdir(parents=True,exist_ok=True); shutil.copyfile(source,dest)
            assets.append(photo)
        term=row['term']; prefix=term[:2] if re.match('[a-z]{2}',term) else '_'
        sense=sense_key(row)
        word_id=by_sense.get(sense) or (legacy.get(sense) if row.get('_pack') else None) or published.get(sense) or legacy.get(sense,'ef2-'+key)
        aliases['ef2-'+key]=word_id
        group=row.get('_pack',row['topic'])
        pack_meta[group]=row.get('_meta',{'topic':row['topic']})
        members=memberships.setdefault(group,[])
        if word_id not in members: members.append(word_id)
        if sense in by_sense:
            continue
        by_sense[sense]=word_id
        if prefix not in dictionary: dictionary[prefix]=read(ROOT/'public/dictionary'/(prefix+'.json'),{})
        entries=dictionary[prefix].get(term,[])
        codes={'noun':{'N','noun','n'},'verb':{'V','verb','v'},'adjective':{'A','adjective','adj'},'adverb':{'R','D','adverb','adv'}}
        matches=[w for w in entries if w['pos'] in codes.get(row['pos'],{row['pos']}) and w['ipa']]
        if not matches and term not in ipa_corrections:
            problems.append(term+' ('+row['pos']+') — '+key);continue
        ipa=ipa_corrections.get(term) or matches[0]
        ipa_source=ipa.get('source') if term in ipa_corrections else 'https://github.com/skypediacode/english-vietnamese-dictionary/tree/388adc0826300912e5b0311c089e0e70494b065f'
        words.append({'id':word_id,'lemmaId':'en-'+term.replace(' ','-'),'term':term,'pos':row['pos'],'level':row['level'],
            'topic':row['topic'],'meaning':row['meaning'],'definition':row['definition'],'example':row['example'],'exampleVi':row['exampleVi'],
            'ipa':ipa['ipa'],'pronunciations':ipa.get('pronunciations',[]),'ipaSource':ipa_source,
            'source':'EnglishFlow; IPA: '+(ipa.get('sourceName','Wiktionary (entry checked)') if term in ipa_corrections else 'Skypedia 388adc0 (includes generated upstream IPA)')+' · CC BY-SA 4.0',
            'collocations':row['collocations'].split(';'),**({'image':{'assetId':photo['id'],'alt':row['meaning'] if row['imageKind']=='literal' else row['exampleVi'],'kind':row['imageKind']}} if photo else {}),
            'audio':{'kind':'device-tts','provider':'Installed English voice on the learner device'},
            'editorial':{'version':1,'author':'EnglishFlow (AI-assisted bilingual authoring)','license':'CC BY-SA 4.0','licenseUrl':'https://creativecommons.org/licenses/by-sa/4.0/','review':'editorial'}})
    if problems:raise ValueError('Missing sourced IPA:\n'+'\n'.join(problems))
    for i,(group,meta) in enumerate(pack_meta.items()):
        topic=meta['topic']
        member_ids=memberships.get(group,[])
        members=[next(w for w in words if w['id']==id) for id in member_ids]
        if len(members)<20: continue
        pack_id=meta.get('id') or next((p['id'] for p in prior.get('packs',[]) if p['topic']==topic and not p.get('exam')),None) or ('ef2-pack-'+str(i+1) if i<10 else 'ef2-pack-'+hashlib.sha256(topic.encode()).hexdigest()[:12])
        exam=next((r['_batch'].upper() for r in data if r.get('_pack')==group),None)
        cover=next((w['image'] for w in members if w.get('image')),None)
        packs.append({'id':pack_id,'name':meta.get('name',topic+' · Khởi đầu' if i<10 else topic),'topic':topic,'description':meta.get('description','Từ theo nghĩa, ví dụ Anh–Việt và cụm từ thông dụng. Có thể thêm ảnh riêng khi học.'),
            'level':meta.get('level',sorted(w['level'] for w in members)[len(members)//2]),'wordIds':[w['id'] for w in members],**({'image':cover} if cover else {}),**({'exam':exam,'stage':meta['stage']} if exam else {})})
    catalog=read(OUT/'learning-catalog.json',{'version':1,'words':[],'packs':[],'articles':[],'media':[],'grammar':[]})
    catalog.update({'words':words,'packs':packs})
    catalog['articles']=[article for source in sorted((ROOT/'content/source').glob('*-lessons.json')) for article in read(source,{}).get('articles',[])]
    credits={}
    for source in sorted((ROOT/'content/source').glob('*-lessons.json')):
        for credit in read(source,{}).get('credits',[]):
            if credit['id'] in credits and credits[credit['id']]!=credit: raise ValueError('Conflicting source credit: '+credit['id'])
            credits[credit['id']]=credit
    catalog['credits']=list(credits.values())
    assert len({a['id'] for a in catalog['articles']})==len(catalog['articles']), 'Duplicate article ID'
    for item in catalog['articles']:
        item['targetWordIds']=[aliases.get(id,id) for id in item.get('targetWordIds',[])]
        for i,question in enumerate(item['questions']):
            question.setdefault('id',item['id']+f'-q{i+1}')
            question.update(lessonId=item['id'],type='choice')
            question.setdefault('acceptedAnswers',[question['answer']])
    catalog['aliases']=aliases
    write(OUT/'learning-catalog.json',catalog); write(OUT/'photo-manifest.json',{'version':1,'assets':assets})
    print('Published:',len(words),'unique senses;',sum(bool(w.get('image')) for w in words),'reviewed photos;',len(packs),'packs')


if __name__=='__main__':
    parser=argparse.ArgumentParser(); parser.add_argument('--fetch',action='store_true'); parser.add_argument('--sheets',action='store_true'); parser.add_argument('--build',action='store_true'); parser.add_argument('--only'); parser.add_argument('--limit',type=int);parser.add_argument('--batch')
    args=parser.parse_args(); data=rows()
    selected=[r for r in data if (not args.only or r['key'] in args.only.split(',')) and (not args.batch or r['_batch']==args.batch)][:args.limit]
    if args.fetch:
        errors={}
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            futures={pool.submit(acquire,r):r for r in selected}
            for future in concurrent.futures.as_completed(futures):
                key=futures[future]['key']
                try:
                    result=future.result()
                    if result[1]!='cached':print(*result,flush=True)
                except Exception as error: errors[key]=str(error); print(key,'ERROR',error,flush=True)
        write(CACHE/'errors.json',errors)
        print('Completed with',len(errors),'source errors',flush=True)
    if args.sheets: sheets(selected)
    if args.build: build(data)
