"""Publish explicitly reviewed bilingual LibriVox lessons from pinned build-time sources."""
import copy
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[1]
CACHE=ROOT/'.artifacts/upgrade-20261204/human-audio'
FFMPEG=shutil.which('ffmpeg') or 'D:/ReactJS/VideoStudio/node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'

def read(path):return json.loads(path.read_text(encoding='utf-8'))
def write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    temp=path.with_suffix('.json.tmp');temp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');temp.replace(path)

def source_lessons():
    source=read(ROOT/'content/source/librivox-lessons.json')
    for extra in sorted((ROOT/'content/source').glob('librivox-lessons-extra-*.json')):
        addition=read(extra)
        source['articles'].extend(addition['articles'])
        source['recordings'].extend(addition['recordings'])
    assert len({a['id'] for a in source['articles']})==len(source['articles']), 'Duplicate human lesson source'
    assert len({r['articleId'] for r in source['recordings']})==len(source['recordings']), 'Duplicate human recording source'
    for article in source['articles']:
        recording=next(r for r in source['recordings'] if r['articleId']==article['id'])
        points=recording['boundaries']
        assert len(points)==len(article['paragraphs'])+1 and all(b>a for a,b in zip(points,points[1:])),article['id']
        assert 60<=points[-1]-points[0]<=300 and recording['reviewNote'],article['id']
        assert all(p['en'].strip() and p['vi'].strip() for p in article['paragraphs']),article['id']
        assert 5<=len(set(article['targetWordIds']))<=12,article['id']+' needs 5–12 relevant vocabulary targets'
        assert len(article['questions'])>=5,article['id']
        for question in article['questions']:
            assert len(set(question['options']))==len(question['options'])>=3 and question['answer'] in question['options'] and question['explanation'].strip(),article['id']
    return source

def main():
    source=source_lessons()
    if '--check-source' in sys.argv:
        print(f"Validated {len(source['articles'])} bilingual human recording lesson sources")
        return
    candidates=read(CACHE/'candidate-manifest.json')
    text_source=read(CACHE/'text-mirror-source.json')
    assert hashlib.sha256((CACHE/'baldwin-18442.txt').read_bytes()).hexdigest()==text_source['sha256'],'Changed pinned reference text'
    catalog_path=ROOT/'public/content/learning-catalog.json';catalog=read(catalog_path)
    aliases=catalog.get('aliases',{})
    asset_path=ROOT/'public/content/audio-manifest.json';previous=read(asset_path)['assets']
    articles=[];lessons=[];assets=[]
    for recording in source['recordings']:
        article=copy.deepcopy(next(a for a in source['articles'] if a['id']==recording['articleId']))
        candidate=next(c for c in candidates['candidates'] if int(c['section_number'])==recording['section'])
        original=ROOT/candidate['localCandidate']
        assert hashlib.sha256(original.read_bytes()).hexdigest()==candidate['sha256'],'Changed original recording'
        points=recording['boundaries'];paragraphs=article['paragraphs']
        assert len(points)==len(paragraphs)+1 and all(b>a for a,b in zip(points,points[1:]))
        assert 60<=points[-1]-points[0]<=300 and recording['reviewNote']
        key=article['id'].replace('reading','listening');path='/optional-media/lessons/'+key+'.mp3';output=ROOT/'public'/path.lstrip('/')
        output.parent.mkdir(parents=True,exist_ok=True)
        # ponytail: paragraph-level ASR timing; use word-level forced alignment when finer subtitle timing is required.
        subprocess.run([FFMPEG,'-v','error','-y','-i',str(original),'-ss',str(points[0]),'-t',str(points[-1]-points[0]),'-codec:a','libmp3lame','-b:a','64k','-ar','22050',str(output)],check=True,timeout=60)
        article['editorial']={'version':1,'author':'James Baldwin (1896); EnglishFlow bilingual adaptation and exercises, AI-assisted','license':'Original English public domain; translation and exercises CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','review':'editorial','sourceUrl':'https://www.gutenberg.org/ebooks/18442'}
        article['targetWordIds']=[aliases.get(id,id) for id in article['targetWordIds']]
        for i,q in enumerate(article['questions']):q.update(id=article['id']+f'-q{i+1}',lessonId=article['id'],type='choice',acceptedAnswers=[q['answer']])
        segments=[{'start':round(points[i]-points[0],3),'end':round(points[i+1]-points[0],3),'en':p['en'],'vi':p['vi']} for i,p in enumerate(paragraphs)]
        segments[0]['en']=recording.get('prefix','')+segments[0]['en'];segments[0]['vi']=recording.get('prefixVi','')+segments[0]['vi']
        duration=segments[-1]['end']
        lesson={'id':key,'title':article['title'],'description':'Truyện văn học James Baldwin (1896), Laura Caldwell đọc cho LibriVox. Bản thu người thật; không trình bày truyện như tin lịch sử đã xác minh. Mốc đoạn ước lượng bằng nhận dạng giọng nói; có thể lệch vài giây.',
          'level':article['level'],'topic':article['topic'],'type':'audio','src':path,'duration':f'{int(duration)//60}:{int(duration)%60:02d}','scene':article['scene'],'image':article['image'],
          'targetWordIds':article['targetWordIds'],'audioKind':'human','credits':[key],'segments':segments,'questions':copy.deepcopy(article['questions']),'editorial':article['editorial']}
        for i,q in enumerate(lesson['questions']):q.update(id=key+f'-q{i+1}',lessonId=key)
        assets.append({'id':key,'title':article['title'],'batch':'classic-stories-1','path':path,'bytes':output.stat().st_size,'sha256':hashlib.sha256(output.read_bytes()).hexdigest(),'duration':duration,'kind':'human',
          'creator':'Laura Caldwell (reader); James Baldwin (original English, 1896); EnglishFlow (Vietnamese translation and exercises, AI-assisted)',
          'license':'Public-domain recording dedication; original English text public domain','licenseUrl':'https://librivox.org/pages/about-librivox/',
          'translationLicense':'EnglishFlow translation and exercises · CC BY 4.0','sourcePage':candidates['sourcePage'],'sourceUrl':candidate['sourceUrl'],'originalSha256':candidate['sha256'],
          'textSource':'https://www.gutenberg.org/ebooks/18442','recordedTextEdition':candidates['originalEdition'],'textMirror':text_source,'retrievedAt':'2026-12-04','caching':True,'redistribution':True,
          'changes':f"Trimmed spoken introduction/outro using source offsets {points[0]}–{points[-1]} seconds; MP3 re-encoded at 64 kbps. Translation and questions added. "+recording['reviewNote'],
          'timingReview':'Grouped Whisper base.en segments checked for monotonicity and compared with original text; estimates, not manual acoustic alignment.'})
        articles.append(article);lessons.append(lesson)
        print(key,round(duration,2),'seconds;',output.stat().st_size,'bytes')
    article_ids={a['id'] for a in articles};lesson_ids={a['id'] for a in lessons}
    catalog['articles']=[a for a in catalog['articles'] if a['id'] not in article_ids]+articles
    catalog['media']=[a for a in catalog['media'] if a['id'] not in lesson_ids]+lessons
    write(catalog_path,catalog);write(asset_path,{'version':1,'assets':[a for a in previous if a['id'] not in lesson_ids]+assets})

if __name__=='__main__':main()
