"""Render original continuous Piper narration; timings come from PCM, never padding."""
import copy
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import wave

ROOT=Path(__file__).resolve().parents[1]
TTS=ROOT/'.artifacts/upgrade-20261204/tts'
CACHE=ROOT/'.artifacts/upgrade-20261204/speech'
FFMPEG=Path('D:/ReactJS/VideoStudio/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe')
SOURCES=[ROOT/'content/source/starter-lessons.json',ROOT/'content/source/authored-lessons.json']
EDITORIAL={'version':1,'author':'EnglishFlow (AI-assisted bilingual authoring)','license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','review':'editorial'}

def digest_file(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def check_sources():
    catalog=json.loads((ROOT/'public/content/learning-catalog.json').read_text(encoding='utf-8'))
    words={word['id'] for word in catalog['words']}
    photos={asset['id'] for asset in json.loads((ROOT/'public/content/photo-manifest.json').read_text(encoding='utf-8'))['assets']}
    authored=json.loads(SOURCES[1].read_text(encoding='utf-8'))['articles']
    assert len(authored)==55 and len({article['id'] for article in authored})==55
    question_ids=set();stems=set();counts=[]
    for article in authored:
        count=len(' '.join(paragraph['en'] for paragraph in article['paragraphs']).split())
        counts.append(count)
        minimum,maximum=(180,250) if article['level'] in ('A1','A2') else (250,500)
        assert minimum<=count<=maximum,(article['id'],count)
        assert 5<=len(article['targetWordIds'])<=12
        assert all(word_id in words for word_id in article['targetWordIds']),article['id']
        assert article['image']['assetId'] in photos
        assert len(article['questions'])>=5
        for paragraph in article['paragraphs']:
            assert paragraph['en'] and len(paragraph['vi'])>50
            assert '\ufffd' not in paragraph['vi'] and not any('?' in token.strip('.,!?;:') for token in paragraph['vi'].split()),article['id']
        positions=[]
        assert len({question['explanation'] for question in article['questions']})==len(article['questions'])
        for question in article['questions']:
            assert question['id'] not in question_ids;question_ids.add(question['id'])
            key=(question['prompt'],question['answer']);assert key not in stems;stems.add(key)
            assert question['lessonId']==article['id'] and question['explanation']
            assert len(question['explanation'])<=350 and not question['explanation'].startswith('Đoạn '),'Use concise question-specific evidence'
            assert question['acceptedAnswers']==[question['answer']]
            assert len(question['options'])==len(set(question['options']))
            assert question['options'].count(question['answer'])==1
            positions.append(question['options'].index(question['answer']))
        assert len(set(positions))>1 and not all(value==positions[index%2] for index,value in enumerate(positions)),article['id']
    assert sum(bool(article.get('narration')) for article in authored)==37
    assert len({article['image']['assetId'] for article in authored})==55
    assert len({article['topic'] for article in authored})==10
    print(f'Checked {len(authored)} authored articles, {len(question_ids)} distinct explained questions, {min(counts)}–{max(counts)} English words, 37 narration selections, 55 covers and 10 topics.')

def main():
    model=TTS/'en_US-ljspeech-medium.onnx'
    identity=json.dumps({'model':digest_file(model),'config':digest_file(Path(str(model)+'.json')),'length_scale':1.45,'sentence_silence':.25},sort_keys=True)
    catalog_path=ROOT/'public/content/learning-catalog.json'
    catalog=json.loads(catalog_path.read_text(encoding='utf-8'))
    lessons=[];assets=[];article_ids=set();authored_index=0;batch_bytes={}
    for source in SOURCES:
      if not source.exists(): continue
      for article in json.loads(source.read_text(encoding='utf-8'))['articles']:
        article_ids.add(article['id'])
        if not article.get('narration',True): continue
        authored=source.name=='authored-lessons.json'
        batch='authored-'+str(authored_index//20+1) if authored else None
        if authored: authored_index+=1
        key=article['id'].replace('reading','listening')
        segments=[];chunks=[];frames=0;rate=None
        for paragraph in article['paragraphs']:
            digest=hashlib.sha256((identity+'\n'+paragraph['en']).encode()).hexdigest()
            path=CACHE/(digest+'.wav');path.parent.mkdir(parents=True,exist_ok=True)
            if not path.exists():
                temporary=path.with_suffix('.pending.wav')
                subprocess.run([str(TTS/'piper/piper.exe'),'--model',str(model),'--output_file',str(temporary),'--length_scale','1.45','--sentence_silence','0.25'],input=paragraph['en'].encode('utf-8'),check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,timeout=90)
                temporary.replace(path)
            with wave.open(str(path),'rb') as wav:
                assert wav.getnchannels()==1 and wav.getsampwidth()==2
                current_rate=wav.getframerate();count=wav.getnframes();pcm=wav.readframes(count)
            if rate is None: rate=current_rate
            assert current_rate==rate,'Inconsistent sample rate'
            start=frames/rate;frames+=count
            segments.append({'start':start,'end':frames/rate,'en':paragraph['en'],'vi':paragraph['vi']})
            chunks.append(pcm)
        duration=frames/rate
        assert 60<=duration<=300,(key,duration)
        compiled=hashlib.sha256((identity+'\n'+json.dumps([p['en'] for p in article['paragraphs']],ensure_ascii=False)).encode()).hexdigest()
        combined=CACHE/(compiled+'-combined.wav')
        if not combined.exists():
            with wave.open(str(combined),'wb') as wav:
                wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(rate);wav.writeframes(b''.join(chunks))
        prefix='/optional-media/lessons/' if authored else '/lessons/'
        output=ROOT/'public'/(prefix.lstrip('/')+key+'.mp3');output.parent.mkdir(parents=True,exist_ok=True)
        temporary=output.with_suffix('.pending.mp3')
        subprocess.run([str(FFMPEG),'-v','error','-y','-i',str(combined),'-codec:a','libmp3lame','-b:a','64k','-ar','22050',str(temporary)],check=True,timeout=60)
        if output.exists() and digest_file(temporary)==digest_file(output): temporary.unlink()
        else: temporary.replace(output)
        lesson={'id':key,'title':article['title'],'description':'Bài kể chuyện nguyên bản của EnglishFlow. Giọng tổng hợp Piper/LJ Speech; không phải bản thu người thật.','level':article['level'],'topic':article['topic'],'type':'audio','src':prefix+output.name,'duration':f'{int(duration)//60}:{int(duration)%60:02d}','scene':article['scene'],'image':article['image'],'targetWordIds':[catalog.get('aliases',{}).get(word_id,word_id) for word_id in article['targetWordIds']],'audioKind':'synthetic','credits':[key],'segments':segments,'questions':copy.deepcopy(article['questions']),'editorial':EDITORIAL}
        for i,q in enumerate(lesson['questions']):q.update(id=f'{key}-q{i+1}',lessonId=key,type='choice',acceptedAnswers=[q['answer']])
        lessons.append(lesson)
        asset={'id':key,'title':article['title'],'path':lesson['src'],'bytes':output.stat().st_size,'sha256':digest_file(output),'duration':duration,'sampleRate':rate,'kind':'synthetic','creator':'EnglishFlow; Piper/LJ Speech synthetic voice','license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','sourcePage':'https://huggingface.co/rhasspy/piper-voices/blob/b145f2ac26522d6a2ccde0164b7b0e48b1e3199c/en/en_US/ljspeech/medium/MODEL_CARD','retrievedAt':'2026-12-04','caching':True,'redistribution':True,'changes':'Original continuous narration; paragraph boundaries from unpadded PCM frame counts; encoded MP3 64 kbps.','timingReview':'PCM boundaries measured automatically; not a claimed human listening audit.'}
        if batch:
            asset['batch']=batch;batch_bytes[batch]=batch_bytes.get(batch,0)+asset['bytes']
            assert batch_bytes[batch]<=200*1024*1024,(batch,'pack exceeds 200 MB')
        assets.append(asset)
        print(key,round(duration,2),'seconds;',asset['bytes'],'bytes',flush=True)
    replaced={lesson['id'] for lesson in lessons}
    catalog['media']=[lesson for lesson in catalog['media'] if lesson['id'] not in replaced]+lessons
    for article in catalog['articles']:
        if article['id'] not in article_ids: continue
        article.pop('narration',None)
        article['editorial']=EDITORIAL
        for i,q in enumerate(article['questions']):q.update(id=article['id']+f'-q{i+1}',lessonId=article['id'],type='choice',acceptedAnswers=[q['answer']])
    catalog_path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    audio_path=ROOT/'public/content/audio-manifest.json'
    previous=json.loads(audio_path.read_text(encoding='utf-8'))['assets'] if audio_path.exists() else []
    audio_path.write_text(json.dumps({'version':1,'assets':[asset for asset in previous if asset['id'] not in replaced]+assets},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true',help='Validate authored sources without generating audio or changing catalogs')
    if parser.parse_args().check:check_sources()
    else:main()
