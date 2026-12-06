"""Prepare real VOA video alignment; publish only explicitly reviewed source clips."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
from concurrent.futures import ThreadPoolExecutor
import copy
import re
from PIL import Image

ROOT=Path(__file__).resolve().parents[1]
CACHE=ROOT/'.artifacts/upgrade-20261204/video-research'
HUMAN=ROOT/'.artifacts/upgrade-20261204/human-audio'
FFMPEG=Path('D:/ReactJS/VideoStudio/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe')

def questions_for(item):
    questions=copy.deepcopy(item['questions'])
    for index,question in enumerate(questions):question.update(id=item['id']+f'-q{index+1}',lessonId=item['id'],type='choice',acceptedAnswers=[question['answer']])
    for salt in range(100):
        for question in questions:question['options'].sort(key=lambda option:hashlib.sha256((question['id']+'\0'+question['prompt']+'\0'+str(salt)+'\0'+option).encode()).hexdigest())
        positions=[question['options'].index(question['answer']) for question in questions]
        if len(set(positions))>1 and not all(value==positions[index%2] for index,value in enumerate(positions)):return questions
    raise ValueError('Cannot distribute video answers: '+item['id'])

def prepare(numbers):
    for number in numbers:
        video=CACHE/f'voa-{number}.mp4'
        if not video.exists():raise FileNotFoundError(video)
        wav=CACHE/f'voa-{number}.wav'
        if not wav.exists():subprocess.run([str(FFMPEG),'-v','error','-y','-i',str(video),'-vn','-ac','1','-ar','16000',str(wav)],check=True,timeout=120)
        prefix=CACHE/f'voa-{number}-asr'
        if not prefix.with_suffix('.json').exists():
            subprocess.run([str(HUMAN/'whisper/Release/whisper-cli.exe'),'-m',str(HUMAN/'ggml-base.en.bin'),'-f',str(wav),'-oj','-otxt','-of',str(prefix),'-t','4','-np'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=600)
        print(f'Prepared VOA {number}: {prefix.name}.json',flush=True)

def source_lessons():
    source=json.loads((ROOT/'content/source/video-lessons.json').read_text(encoding='utf-8'))
    result=subprocess.run(['node','--input-type=module','-e',"import {words} from './src/data.ts';console.log(JSON.stringify(words.map(w=>w.id)));"],cwd=ROOT,capture_output=True,text=True,encoding='utf-8',check=True)
    word_ids=set(json.loads(result.stdout));seen=set();question_ids=set();question_stems=set()
    for lesson in source['lessons']:
        assert lesson['id'] not in seen;seen.add(lesson['id'])
        original=ROOT/lesson['localCandidate']
        assert hashlib.sha256(original.read_bytes()).hexdigest()==lesson['originalSha256']
        assert 60<=lesson['clipEnd']-lesson['clipStart']<=300
        assert lesson['segments'][0]['start']==lesson['clipStart'] and lesson['segments'][-1]['end']==lesson['clipEnd']
        for index,segment in enumerate(lesson['segments']):
            assert segment['en'] and segment['vi'] and segment['end']>segment['start']
            if index:assert segment['start']==lesson['segments'][index-1]['end']
        assert 5<=len(set(lesson['targetWordIds']))<=12 and all(word_id in word_ids for word_id in lesson['targetWordIds'])
        assert len(lesson['questions'])>=5 and all(question['answer'] in question['options'] and question['explanation'] for question in lesson['questions'])
        for question in questions_for(lesson):
            assert question['id'] not in question_ids;question_ids.add(question['id'])
            stem=(question['prompt'],question['answer']);assert stem not in question_stems;question_stems.add(stem)
            assert len(set(question['options']))==len(question['options'])>=3 and question['options'].count(question['answer'])==1
        assert lesson['rightsReview']['creator']=='VOA Learning English' and not lesson['rightsReview']['explicitThirdPartyCredits']
        assert len(lesson['rightsReview']['reviewedFrames'])>=4 and lesson['transcriptReview']
        assert lesson['coverTimestamp'] in lesson['rightsReview']['reviewedFrames'] and lesson['clipStart']<=lesson['coverTimestamp']<=lesson['clipEnd']
        assert lesson['coverAlt'] and lesson['coverReview']
    return source

def build():
    source=source_lessons();media=[];assets=[];photo_assets=[];batch_bytes={}
    for index,item in enumerate(source['lessons']):
        key=item['id'];batch='video-'+str(index//10+1);path='/optional-media/videos/'+key+'.mp4'
        output=ROOT/'public'/path.lstrip('/');output.parent.mkdir(parents=True,exist_ok=True)
        temporary=output.with_suffix('.pending.mp4');duration=item['clipEnd']-item['clipStart']
        source_hash=hashlib.sha256(json.dumps(item,ensure_ascii=False,sort_keys=True).encode()).hexdigest()
        encode_key=hashlib.sha256(json.dumps([item['originalSha256'],item['clipStart'],item['clipEnd'],'H264-fast-crf26/AAC64k-v1']).encode()).hexdigest()
        cache_path=CACHE/(key+'-encode.json')
        cached=json.loads(cache_path.read_text(encoding='utf-8')) if cache_path.exists() else {}
        valid=output.exists() and cached.get('encodeKey')==encode_key and cached.get('outputSha256')==hashlib.sha256(output.read_bytes()).hexdigest()
        if not valid:
            subprocess.run([str(FFMPEG),'-v','error','-y','-i',str(ROOT/item['localCandidate']),'-ss',str(item['clipStart']),'-t',str(duration),'-c:v','libx264','-preset','fast','-crf','26','-c:a','aac','-b:a','64k','-movflags','+faststart',str(temporary)],check=True,timeout=180)
            temporary.replace(output)
        cache_path.write_text(json.dumps({'encodeKey':encode_key,'sourceHash':source_hash,'outputSha256':hashlib.sha256(output.read_bytes()).hexdigest()})+'\n',encoding='utf-8')
        cover_path='/optional-media/photos/'+key+'-cover.webp';cover=ROOT/'public'/cover_path.lstrip('/');cover.parent.mkdir(parents=True,exist_ok=True)
        cover_key=hashlib.sha256(json.dumps([item['originalSha256'],item['coverTimestamp'],'webp-quality80-v1']).encode()).hexdigest()
        cover_cache=CACHE/(key+'-cover.json');cover_record=json.loads(cover_cache.read_text(encoding='utf-8')) if cover_cache.exists() else {}
        if not (cover.exists() and cover_record.get('key')==cover_key and cover_record.get('sha256')==hashlib.sha256(cover.read_bytes()).hexdigest()):
            temporary_cover=cover.with_suffix('.pending.webp')
            frame=CACHE/(key+'-cover-frame.jpg')
            subprocess.run([str(FFMPEG),'-v','error','-y','-ss',str(item['coverTimestamp']),'-i',str(ROOT/item['localCandidate']),'-frames:v','1','-q:v','2',str(frame)],check=True,timeout=30)
            with Image.open(frame) as image:image.convert('RGB').save(temporary_cover,format='WEBP',quality=80)
            temporary_cover.replace(cover)
        cover_sha=hashlib.sha256(cover.read_bytes()).hexdigest();cover_cache.write_text(json.dumps({'key':cover_key,'sha256':cover_sha})+'\n',encoding='utf-8')
        with Image.open(cover) as image:width,height=image.size
        photo_assets.append({'id':key+'-cover','title':item['title']+' — actual video frame','path':cover_path,'batch':batch,'provider':'VOA Learning English','creator':'VOA Learning English','license':'Public domain — frame extracted from original VOA Learning English video','licenseUrl':source['rightsPolicy']['url'],'sourcePage':item['sourcePage'],'sourceUrl':item['sourceVideoUrl'],'originalSha256':item['originalSha256'],'frameTimestamp':item['coverTimestamp'],'width':width,'height':height,'bytes':cover.stat().st_size,'sha256':cover_sha,'retrievedAt':'2026-12-04','caching':True,'redistribution':True,'changes':'One reviewed video frame extracted at the source timestamp; encoded WebP quality80. No generated image.','review':{'kind':'visual','note':item['coverReview'],'reviewedOn':'2026-12-04'}})
        probe=subprocess.run([str(FFMPEG),'-hide_banner','-i',str(output)],capture_output=True,text=True,encoding='utf-8',errors='replace')
        match=re.search(r'Duration: (\d+):(\d+):(\d+(?:\.\d+)?)',probe.stderr)
        assert match,'Cannot measure encoded video duration'
        measured=int(match[1])*3600+int(match[2])*60+float(match[3]);assert abs(measured-duration)<.25
        questions=questions_for(item)
        lesson={key:item[key] for key in ('id','title','description','level','topic','scene','targetWordIds')}
        lesson['image']={'assetId':key+'-cover','alt':item['coverAlt'],'kind':'context'}
        lesson.update(type='video',src=path,duration=f'{int(measured)//60}:{int(measured)%60:02d}',audioKind='human',credits=[key],segments=[{**segment,'start':round(segment['start']-item['clipStart'],3),'end':round(segment['end']-item['clipStart'],3)} for segment in item['segments']],questions=questions,editorial={'version':1,'author':'VOA Learning English; EnglishFlow Vietnamese translation and exercises (AI-assisted)','license':'Original VOA video/text public domain; EnglishFlow translation/exercises CC BY 4.0','licenseUrl':source['rightsPolicy']['url'],'review':'editorial','sourceUrl':item['sourcePage']})
        asset={'id':key,'title':item['title'],'batch':batch,'path':path,'bytes':output.stat().st_size,'sha256':hashlib.sha256(output.read_bytes()).hexdigest(),'kind':'video','mime':'video/mp4','duration':measured,'creator':'VOA Learning English','license':'Public domain — original VOA Learning English video','licenseUrl':source['rightsPolicy']['url'],'sourcePage':item['sourcePage'],'sourceUrl':item['sourceVideoUrl'],'originalSha256':item['originalSha256'],'retrievedAt':'2026-12-04','caching':True,'redistribution':True,'changes':f"Continuous clip {item['clipStart']}–{item['clipEnd']} seconds; H.264/AAC re-encode; EnglishFlow Vietnamese subtitles and exercises.",'timingReview':item['transcriptReview'],'rightsReview':item['rightsReview']}
        asset['provider']='VOA Learning English'
        assert asset['bytes']<20*1024*1024,'Video file exceeds 20 MB'
        batch_bytes[batch]=batch_bytes.get(batch,0)+asset['bytes']+cover.stat().st_size;assert batch_bytes[batch]<200*1024*1024
        media.append(lesson);assets.append(asset);print(key,round(measured,2),'seconds',asset['bytes'],'bytes',flush=True)
    # Root merges this fragment centrally; existing human/synthetic catalogs are never rewritten here.
    fragment=CACHE/'built-video-lessons.json';temporary_fragment=fragment.with_suffix('.json.tmp')
    temporary_fragment.write_text(json.dumps({'sourceSha256':hashlib.sha256((ROOT/'content/source/video-lessons.json').read_bytes()).hexdigest(),'media':media,'assets':assets,'photoAssets':photo_assets},ensure_ascii=False,indent=2)+'\n',encoding='utf-8');temporary_fragment.replace(fragment)

def publish():
    source_lessons()
    fragment=json.loads((CACHE/'built-video-lessons.json').read_text(encoding='utf-8'))
    assert fragment['sourceSha256']==hashlib.sha256((ROOT/'content/source/video-lessons.json').read_bytes()).hexdigest(),'Video source changed; run --build before --publish'
    for name,field,additions in [('learning-catalog.json','media',fragment['media']),('audio-manifest.json','assets',fragment['assets']),('photo-manifest.json','assets',fragment['photoAssets'])]:
        path=ROOT/'public/content'/name;document=json.loads(path.read_text(encoding='utf-8'))
        replaced={item['id'] for item in additions}
        document[field]=[item for item in document[field] if item['id'] not in replaced]+additions
        temporary=path.with_suffix('.json.tmp');temporary.write_text(json.dumps(document,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');temporary.replace(path)
    print('Published',len(fragment['media']),'video lessons without replacing unrelated media')

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--prepare',help='Comma-separated cached VOA numbers to transcribe');parser.add_argument('--check-source',action='store_true');parser.add_argument('--build',action='store_true');parser.add_argument('--publish',action='store_true');args=parser.parse_args()
    if args.prepare:
        with ThreadPoolExecutor(max_workers=2) as pool:list(pool.map(lambda number:prepare([number]),[int(value) for value in args.prepare.split(',')]))
    elif args.check_source:print('Checked',len(source_lessons()['lessons']),'reviewed real-video sources')
    elif args.build or args.publish:
        if args.build:build()
        if args.publish:publish()
    else:parser.error('Choose --prepare, --check-source, --build or --publish')
