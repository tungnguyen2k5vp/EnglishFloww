import assert from "node:assert/strict";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {articles,grammarLessons,mediaLessons,words} from "../src/data.ts";
import {libraryPacks} from "../src/open-content-data.ts";
import {initialState,validateWord} from "../src/domain.ts";
import {vocabularyPracticeQuestion} from "../src/vocabulary-questions.ts";
import {expansionWords} from "../src/library-expansion.ts";
const read=async name=>JSON.parse(await readFile("public/content/"+name,"utf8"));
const catalog=await read("learning-catalog.json"),photos=(await read("photo-manifest.json")).assets,audio=(await read("audio-manifest.json")).assets;
const ids=new Set(words.map(w=>w.id)),photoIds=new Set(photos.map(a=>a.id));
assert.equal(ids.size,words.length);
assert.equal(new Set(catalog.words.map(w=>JSON.stringify([w.term.toLowerCase(),w.pos,w.meaning.toLowerCase()]))).size,catalog.words.length,"Duplicate curated senses");
assert.equal(new Set(articles.map(a=>a.id)).size,articles.length,"Duplicate article IDs");
assert.equal(new Set(mediaLessons.map(a=>a.id)).size,mediaLessons.length,"Duplicate media IDs");
for(const w of catalog.words){assert.ok(validateWord(w),w.id);assert.ok(w.definition&&w.exampleVi&&w.ipaSource&&w.audio?.provider,w.id);if(w.image)assert.ok(photoIds.has(w.image.assetId),"Photo missing "+w.id);}
for(const pack of libraryPacks){assert.equal(new Set(pack.wordIds).size,pack.wordIds.length);for(const id of pack.wordIds)assert.ok(ids.has(id),id);}
for(const asset of [...photos,...audio]){assert.ok(asset.creator&&asset.license&&asset.licenseUrl&&asset.sourcePage);const file=await readFile("public"+asset.path);assert.equal(file.length,asset.bytes);assert.equal(createHash("sha256").update(file).digest("hex"),asset.sha256);}
for(const a of catalog.articles){assert.ok(photoIds.has(a.image?.assetId),a.id);assert.ok(a.targetWordIds.length>=5&&a.targetWordIds.length<=12,a.id);a.targetWordIds.forEach(id=>assert.ok(ids.has(id),a.id+": "+id));assert.ok(a.questions.length>=5,a.id);assert.ok(a.paragraphs.every(p=>p.en.trim()&&p.vi.trim()),a.id);assert.ok(a.paragraphs.reduce((n,p)=>n+p.en.split(/\s+/).length,0)>=100,a.id);}
for(const m of catalog.media){assert.ok(m.segments[0].start===0);assert.ok(m.segments.at(-1).end>=60&&m.segments.at(-1).end<=300);m.segments.forEach((s,i)=>{assert.ok(s.en&&s.vi&&s.end>s.start);if(i)assert.equal(s.start,m.segments[i-1].end);});assert.ok(audio.some(a=>a.path===m.src));}
for(const g of catalog.grammar){assert.ok(g.questions.length>=10&&g.commonErrors.length&&g.comparison);g.prerequisites.forEach(id=>assert.ok(grammarLessons.some(l=>l.id===id)));}
const publishedQuestions=[...catalog.articles,...catalog.media,...catalog.grammar].flatMap(l=>l.questions);
assert.equal(new Set(publishedQuestions.map(q=>q.id)).size,publishedQuestions.length,"Duplicate published question IDs");
for(const q of publishedQuestions)assert.ok(q.id&&q.type&&q.lessonId&&q.acceptedAnswers?.includes(q.answer),q.prompt);
const practiceState=initialState(),practiceQuestions=catalog.words.map(w=>vocabularyPracticeQuestion(practiceState,w,"choice"));
const lessonQuestions=[...articles,...mediaLessons,...grammarLessons].flatMap(l=>l.questions);
const questions=[...lessonQuestions,...practiceQuestions];
for(const q of questions){assert.ok(q.explanation?.trim()&&q.answer?.trim());assert.equal(new Set(q.options).size,q.options.length);assert.ok(q.options.includes(q.answer));if(q.acceptedAnswers)assert.ok(q.acceptedAnswers.includes(q.answer));}
const memberships=libraryPacks.reduce((n,p)=>n+p.wordIds.length,0);
const photographed=new Set(catalog.words.filter(w=>photoIds.has(w.image?.assetId)).map(w=>w.id));
const runtimeWords=new Map(words.map(w=>[w.id,w]));
for(const w of expansionWords)assert.ok(validateWord(w),w.id);
const qualifiedPacks=libraryPacks.filter(p=>p.wordIds.length>=50);
const packWordIds=new Set(libraryPacks.flatMap(p=>p.wordIds));
const packHeadwordPos=new Set([...packWordIds].map(id=>{const w=runtimeWords.get(id);return w.term.toLowerCase()+"|"+w.pos.toLowerCase();}));
const expansion=await read("library-expansion.json"), exams=await read("ielts-tests.json");
const books=JSON.parse(await readFile("public/books/library/catalog.json","utf8"));
assert.ok(qualifiedPacks.length>=60&&memberships>=3000&&packHeadwordPos.size>=2500);
const qualifiedTargets=a=>a.targetWordIds?.length>=5&&a.targetWordIds.length<=12&&a.targetWordIds.every(id=>ids.has(id));
const qualifiedArticles=articles.filter(a=>{const length=a.paragraphs.reduce((n,p)=>n+p.en.trim().split(/\s+/).length,0);return length>=100&&length<=700&&a.paragraphs.every(p=>p.en.trim()&&p.vi.trim())&&photoIds.has(a.image?.assetId)&&qualifiedTargets(a)&&a.questions.length>=5;});
const qualifiedMedia=mediaLessons.filter(m=>m.segments[0]?.start===0&&m.segments.at(-1)?.end>=60&&m.segments.at(-1)?.end<=300&&m.segments.every(s=>s.en&&s.vi&&s.end>s.start)&&photoIds.has(m.image?.assetId)&&qualifiedTargets(m)&&m.questions.length>=5&&audio.some(a=>a.path===m.src));
const questionKey=q=>JSON.stringify([q.prompt.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "),q.answer.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ")]);
const uniqueQuestions=list=>new Set(list.map(questionKey)).size;
const report={date:"2026-12-07",photoPolicy:"Photos are optional for new vocabulary. Existing reviewed photos and the personal photo picker remain available.",targets:{packs:60,memberships:3000,uniqueSenses:2500,articles:100,longListening:60,humanRecordings:20,videos:20,grammar:80,distinctQuestions:1500,bilingualStories:20,mixedStories:20,books:10},actual:{
 packs:libraryPacks.length,memberships,uniqueSenses:new Set(libraryPacks.flatMap(p=>p.wordIds)).size,
 photographedSenses:catalog.words.filter(w=>photoIds.has(w.image?.assetId)).length,
 fullyPhotographedPacks:libraryPacks.filter(p=>p.wordIds.every(id=>catalog.words.some(w=>w.id===id&&w.image))).length,
 qualifiedPacksOfAtLeastFifty:qualifiedPacks.length,qualifiedMemberships:qualifiedPacks.reduce((n,p)=>n+p.wordIds.length,0),uniqueCuratedSenses:catalog.words.length,
 examPacks:Object.fromEntries(["TOEIC","IELTS"].map(exam=>[exam,Object.fromEntries(["A2","B1","B2"].map(level=>[level,libraryPacks.filter(p=>p.exam===exam&&p.level===level).length]))])),
 articles:articles.length,longListening:mediaLessons.filter(m=>m.type==='audio'&&m.segments.at(-1)?.end>=60).length,
 qualifiedArticles:qualifiedArticles.length,qualifiedLongListening:qualifiedMedia.filter(m=>m.type==='audio').length,
 verifiedNewSyntheticLessons:catalog.media.filter(m=>m.audioKind==='synthetic').length,
 verifiedNewHumanLessons:qualifiedMedia.filter(m=>m.type==='audio'&&m.audioKind==='human').length,
 shortSentenceRecordings:mediaLessons.filter(m=>m.segments.at(-1)?.end<10).length,
 videos:mediaLessons.filter(m=>m.type==='video').length,
 qualifiedRealVideos:qualifiedMedia.filter(m=>m.type==='video'&&m.audioKind==='human').length,
 grammar:grammarLessons.length,grammarWithTenQuestions:grammarLessons.filter(g=>g.questions.length>=10).length,
 distinctLessonQuestions:uniqueQuestions(lessonQuestions),contextualVocabularyQuestions:uniqueQuestions(practiceQuestions),distinctQuestions:uniqueQuestions(questions),
 packHeadwordPos:packHeadwordPos.size,expansionSenses:expansionWords.length,bilingualStories:expansion.stories.length,mixedStories:expansion.mixed.length,archiveNews:expansion.news.length,
 books:Array.isArray(books)?books.length:books.books.length,ieltsSets:exams.tests.length,ieltsMiniReading:exams.tests.filter(t=>t.mode==='mini'&&t.skill==='Reading').length,ieltsMiniListening:exams.tests.filter(t=>t.mode==='mini'&&t.skill==='Listening').length,ieltsFullReading:exams.tests.filter(t=>t.mode==='full'&&t.skill==='Reading').length,ieltsFullListening:exams.tests.filter(t=>t.mode==='full'&&t.skill==='Listening').length,ieltsQuestionMemberships:exams.tests.flatMap(t=>t.sections.flatMap(s=>s.questions)).length
 },notes:["Vocabulary expansion and new story texts have automated checks and machine editorial review. Their individual entries have not been reviewed by a human editor.","A1–B2 are EnglishFlow level estimates.","Synthetic audio uses measured PCM boundaries. Human recordings have verified provenance and editorial transcript comparison. Some paragraph timestamps are ASR estimates.","Identical reading/listening question stems with the same answer count once. IELTS question memberships are reported separately from that metric.","Full IELTS Listening recordings are synthetic original practice audio. The four-skill mock uses four separate timed attempts and reports raw scores or self-assessment."]};
await mkdir("docs",{recursive:true});await writeFile("docs/CONTENT_QUALITY.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify(report,null,2));
