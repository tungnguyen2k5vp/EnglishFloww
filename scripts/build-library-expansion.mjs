import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const source='content/source/library-expansion.json';
const input=JSON.parse(await readFile(source,'utf8'));
const curriculum=JSON.parse(await readFile('content/source/vocabulary-curriculum.json','utf8'));
const catalog=JSON.parse(await readFile('public/content/learning-catalog.json','utf8'));
const known=new Map(catalog.words.map(w=>[w.id,w]));
for(const pack of curriculum.packs)for(const w of pack.senses)known.set(w.id,w);
for(const item of input.mixed)for(const t of item.targets){if(![...known.values()].some(w=>w.term.toLowerCase()===t.term.toLowerCase())){const shard=JSON.parse(await readFile('public/dictionary/'+t.term.slice(0,2)+'.json','utf8'));const w=shard[t.term]?.find(w=>w.meaning.toLowerCase().includes(t.meaning.toLowerCase()))??shard[t.term]?.[0];if(w)known.set(w.id,w);}}
const all=[...known.values()];
for(const item of [...input.stories,...input.mixed,...input.news]){
 const text=item.paragraphs.map(p=>p.en+' '+p.vi).join(' ');
 for(const q of item.questions)q.options??=[];
 if(item.targets)for(const t of item.targets){const found=all.find(w=>w.term.toLowerCase()===t.term.toLowerCase()&&w.meaning.toLowerCase().includes(t.meaning.toLowerCase()))??all.find(w=>w.term.toLowerCase()===t.term.toLowerCase()); if(!found)throw Error('Missing target '+t.term);t.senseId=found.id;}
 item.targetSenseIds=item.targets?.map(t=>t.senseId)??all.filter(w=>new RegExp(`\\b${w.term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`,'i').test(text)).slice(0,6).map(w=>w.id);
 if(item.contentType==='bilingual'&&!item.questions.length){const end=item.paragraphs.at(-1);item.questions=[{id:item.id+'-meaning',type:'choice',prompt:'Đoạn kết của câu chuyện nói gì?',options:[end.vi,item.paragraphs[0].vi,'Câu chuyện chưa có kết thúc.'],answer:end.vi,explanation:'Đáp án diễn đạt đầy đủ đoạn kết: '+end.en}];}
 if(!item.targetSenseIds.length)throw Error('No target senses: '+item.id);
 if(!item.paragraphs.length||!item.provenance.license||item.provenance.review!=='machine-reviewed')throw Error('Incomplete provenance');
}
const hosts=new Set(['www.nasa.gov','science.nasa.gov','www.isro.gov.in','www.who.int','olympics.com','www.unesco.org','unfccc.int']);
if(process.argv.includes('--refresh-sources')){
 await mkdir('content/cache/news',{recursive:true});
 // ponytail: fixed eight source pages, 1 MiB/page and one retry; add a reviewed feed adapter before increasing this bound.
 for(const n of input.news.slice(0,10)){
  const url=new URL(n.sourceUrl);if(url.protocol!=='https:'||!hosts.has(url.hostname))throw Error('Unapproved source');
  const path=`content/cache/news/${n.id}.json`;let cached;try{cached=JSON.parse(await readFile(path,'utf8'));}catch{}
  if(cached&&Date.now()-Date.parse(cached.checkedAt)<86400000){n.sourceCheck=cached;continue;}
  let result;for(let attempt=0;attempt<2;attempt++){try{const r=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error',headers:{'User-Agent':'EnglishFlow content audit/1.0'}});if(!r.ok)throw Error(`HTTP ${r.status}`);const chunks=[];let size=0;for await(const chunk of r.body){size+=chunk.length;if(size>1048576)throw Error('Source exceeds 1 MiB');chunks.push(chunk);}const bytes=Buffer.concat(chunks);result={checkedAt:new Date().toISOString(),status:'reachable',bytes:size,sha256:createHash('sha256').update(bytes).digest('hex')};break;}catch(e){result={checkedAt:new Date().toISOString(),status:'unavailable',error:String(e.message)};}}
  await writeFile(path,JSON.stringify(result,null,2)+'\n');n.sourceCheck=result;console.log(n.id,result.status);
 }
}
for(const n of input.news){n.retrievedAt=n.sourceCheck?.status==='reachable'?n.sourceCheck.checkedAt:null;}
const words=[...new Map([...curriculum.packs.flatMap(p=>p.senses),...all.filter(w=>input.mixed.some(m=>m.targetSenseIds.includes(w.id)))].map(w=>[w.id,w])).values()];
const packWordIds=Object.fromEntries(curriculum.packs.map(p=>[p.id,p.senses.map(w=>w.id)]));
const output={...input};
const ids=[...input.stories,...input.mixed,...input.news].map(i=>i.id);if(new Set(ids).size!==ids.length)throw Error('Duplicate content IDs');
await writeFile(source,JSON.stringify(input,null,2)+'\n');
await writeFile('public/content/library-expansion.json',JSON.stringify(output,null,2)+'\n');
await writeFile('public/content/vocabulary-expansion.json',JSON.stringify({version:1,words,packWordIds},null,2)+'\n');
console.log(`Built ${input.stories.length} bilingual stories, ${input.mixed.length} mixed stories, ${input.news.length} archive summaries, ${words.length} vocabulary senses.`);
