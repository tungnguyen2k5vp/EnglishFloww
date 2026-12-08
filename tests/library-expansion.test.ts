import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {expansionWords,expansionPackWordIds,orderIsCorrect,type LibraryExpansion} from '../src/library-expansion.ts';
import {libraryPacks,libraryWords} from '../src/open-content-data.ts';
import {curatedWords} from '../src/curated-content.ts';
const data=JSON.parse(readFileSync(new URL('../public/content/library-expansion.json',import.meta.url),'utf8')) as LibraryExpansion;
assert.equal(data.stories.length,20);assert.equal(data.mixed.length,20);assert.ok(data.news.length>=6);
const words=new Map([...curatedWords,...libraryWords,...expansionWords].map(w=>[w.id,w]));
const packs=libraryPacks.map(p=>({...p,wordIds:[...new Set([...p.wordIds,...(expansionPackWordIds[p.id]??[])])]}));
assert.equal(packs.length,60);assert.ok(packs.every(p=>p.wordIds.length>=50));
assert.ok(packs.reduce((n,p)=>n+p.wordIds.length,0)>=3000);
assert.ok(new Set(packs.flatMap(p=>p.wordIds)).size>=2500);
// A stricter lower bound avoids inflating the total with synonymous translations under different IDs.
assert.ok(new Set(packs.flatMap(p=>p.wordIds).map(id=>{const w=words.get(id)!;return w.term.toLowerCase()+'|'+w.pos.toLowerCase();})).size>=2500);
for(const p of packs)for(const id of p.wordIds)assert.ok(words.has(id),`${p.id}: unresolved ${id}`);
const ids=new Set<string>();const questions=new Set<string>();const orderAnswers=new Set<string>();
for(const s of [...data.stories,...data.mixed,...data.news]){
 assert.ok(!ids.has(s.id));ids.add(s.id);assert.ok(s.targetSenseIds.length>0);assert.ok(s.targetSenseIds.every(id=>words.has(id)));
 assert.equal(s.provenance.review,'machine-reviewed');assert.ok(s.provenance.licenseUrl.startsWith('https://'));
 assert.ok(Number.isFinite(Date.parse(s.publishedAt)));assert.ok(s.paragraphs.every(p=>p.vi.length>30));
 if(s.contentType==='bilingual'){assert.ok(s.paragraphs.length>=3);assert.ok(s.paragraphs.every(p=>p.en.length>30));}
 if(s.contentType==='mixed'){
  assert.ok(s.paragraphs[0].vi.split(/\s+/).length>=70);assert.ok(s.targets?.every(t=>s.paragraphs[0].vi.includes(t.term)));
  const q=s.questions[0];assert.ok(q.tokens?.length);assert.ok(orderIsCorrect(q.tokens!,q.answer));assert.ok(!orderAnswers.has(q.answer));orderAnswers.add(q.answer);
  assert.ok(!orderIsCorrect([...q.tokens!].reverse(),q.answer));
 }
 if(s.contentType==='news'){assert.equal(s.rightsMode,'original-summary-with-source-link');assert.ok(s.sourceUrl?.startsWith('https://'));assert.ok(s.publishedAt<'2026-12-07');if(s.retrievedAt)assert.equal(s.sourceCheck?.status,'reachable');}
 for(const q of s.questions){assert.ok(!questions.has(q.id));questions.add(q.id);assert.ok(q.answer&&q.explanation);}
}
const source=JSON.parse(readFileSync(new URL('../content/source/vocabulary-curriculum.json',import.meta.url),'utf8'));
assert.equal(source.packs.length,30);assert.ok(source.packs.every((p:{senses:{meaning:string}[]})=>p.senses.every(w=>!/^Dạng phân từ|^hiện tại phân từ|^Động từ chia|^Như |^Xem /i.test(w.meaning))));
console.log(JSON.stringify({packs:packs.length,memberships:packs.reduce((n,p)=>n+p.wordIds.length,0),uniquePackSenses:new Set(packs.flatMap(p=>p.wordIds)).size,bilingual:data.stories.length,mixed:data.mixed.length,news:data.news.length,questions:questions.size}));
