import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const source=JSON.parse((await readFile(new URL('../content/source/book-library.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''));
await mkdir(new URL('../public/books/library/',import.meta.url),{recursive:true});
const catalog=[];
for(const book of source){
 let text;
 if(book.file) text=await readFile(new URL('../public/books/'+book.file,import.meta.url),'utf8');
 else { if(!/^https:\/\/www\.gutenberg\.org\/ebooks\/\d+\.txt\.utf-8$/.test(book.textUrl))throw Error('Source outside allowlist');const target=new URL('../public/books/'+book.id+'.txt',import.meta.url);try{text=await readFile(target,'utf8');}catch{let failure;for(let attempt=0;attempt<2;attempt++){try{const response=await fetch(book.textUrl,{signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('Source failed '+book.id);const reader=response.body.getReader();let total=0;const chunks=[];while(true){const part=await reader.read();if(part.done)break;total+=part.value.length;if(total>24*1024*1024){await reader.cancel();throw Error('Source too large');}chunks.push(Buffer.from(part.value));}text=Buffer.concat(chunks).toString('utf8');failure=null;break;}catch(error){failure=error;}}if(failure)throw failure;await writeFile(target,text);} }
 const body=text.replace(/\r/g,'').replace(/^[\s\S]*?\*\*\* START OF[^\n]*\n/,'').replace(/\*\*\* END OF[\s\S]*$/,'');
 const chunks=body.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean);
 const heading=p=>/^(?:(?:CHAPTER|Chapter)\s+(?:[A-Z-]+|[IVXLCDM]+|\d+)\b|[IVXLCDM]+\.?\n)/.test(p)&&p.length<300&&(p.match(/(?:CHAPTER|Chapter)\s/g)||[]).length<2;
 // Contents duplicate chapter titles; the last occurrence is the actual chapter.
 const last=new Map();chunks.forEach((p,i)=>{if(heading(p))last.set(p.split('\n')[0].trim()+(book.id==='treasure-island'&&p.includes('The Jolly-boat')?'-jolly-boat':''),i);});
 const starts=Array.from(last.values()).sort((a,b)=>a-b);
 const chapters=starts.length>1?starts.map((start,i)=>({id:'chapter-'+(i+1),title:chunks[start].replace(/\n/g,' '),paragraphs:chunks.slice(start+1,starts[i+1]??chunks.length).map(p=>p.replace(/\n/g,' '))})).filter(c=>c.paragraphs.length):[{id:'text',title:book.title,paragraphs:chunks.map(p=>p.replace(/\n/g,' '))}];
 if(body.length<10000||chapters.length<2)throw Error('Missing full text/chapters '+book.id);
 const record={...book,chapters,source:book.source,license:'Project Gutenberg public domain in the USA; check local law',reviewStatus:'machine-reviewed',contentVersion:1,description:chapters[0].paragraphs.find(p=>p.length>120)?.slice(0,300)||book.title,byteLength:Buffer.byteLength(text),sha256:createHash('sha256').update(text).digest('hex')};delete record.file;delete record.textUrl;
 await writeFile(new URL('../public/books/library/'+book.id+'.json',import.meta.url),JSON.stringify(record));catalog.push({...book,chapterCount:chapters.length,paragraphCount:chapters.reduce((n,c)=>n+c.paragraphs.length,0),license:record.license,description:record.description,byteLength:record.byteLength,sha256:record.sha256});
}
await writeFile(new URL('../public/books/library/catalog.json',import.meta.url),JSON.stringify(catalog,null,2));console.log('Built '+catalog.length+' complete books, '+catalog.reduce((n,b)=>n+b.chapterCount,0)+' chapters');

