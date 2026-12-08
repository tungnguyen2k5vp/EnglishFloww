export interface BookChapter { id: string; title: string; paragraphs: string[] }
export interface LibraryBook { id: string; title: string; author: string; chapters: BookChapter[]; source: string; license: string; imported?: boolean; originalBase64?: string; byteLength?: number; category?: string; description?: string }
function crc32(bytes:Uint8Array){let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
const LIMIT = 24 * 1024 * 1024;
export function safePath(base: string, href: string): string {
  if (!href || /[\\\u0000]|^[a-z]+:|^\/|%2e|%2f|%5c/i.test(href)) throw Error('Đường dẫn EPUB không an toàn.');
  const out = base.split('/').slice(0, -1);
  for (const part of href.split('#')[0].split('/')) { if (part === '..') { if (!out.length) throw Error('EPUB vượt thư mục gốc.'); out.pop(); } else if (part && part !== '.') out.push(part); }
  return out.join('/');
}
export async function unzipEpub(bytes: Uint8Array): Promise<Map<string, Uint8Array>> {
  if (bytes.length > LIMIT || bytes.length < 22) throw Error('EPUB phải nhỏ hơn 24 MB và là tệp ZIP hợp lệ.');
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) if (v.getUint32(i,true) === 0x06054b50) { end=i; break; }
  if (end < 0 || v.getUint16(end+4,true) || v.getUint16(end+6,true)) throw Error('ZIP không được hỗ trợ.');
  const count=v.getUint16(end+10,true); let at=v.getUint32(end+16,true), total=0; const files=new Map<string,Uint8Array>();
  if (count>1500) throw Error('EPUB có quá nhiều tệp.');
  for(let n=0;n<count;n++) {
    if(at+46>bytes.length || v.getUint32(at,true)!==0x02014b50) throw Error('Thư mục ZIP hỏng.');
    const flags=v.getUint16(at+8,true), method=v.getUint16(at+10,true), packed=v.getUint32(at+20,true), size=v.getUint32(at+24,true), nl=v.getUint16(at+28,true), extra=v.getUint16(at+30,true), comment=v.getUint16(at+32,true), offset=v.getUint32(at+42,true);
    if(at+46+nl+extra+comment>bytes.length || flags&1 || ![0,8].includes(method) || size>8*1024*1024 || (total+=size)>48*1024*1024 || size>Math.max(1024*1024,packed*200)) throw Error('EPUB mã hóa, quá lớn hoặc nén không an toàn.');
    const name=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(at+46,at+46+nl)); at+=46+nl+extra+comment;
    if(name.endsWith('/')) continue;
    if(safePath('',name)!==name || files.has(name) || offset+30>bytes.length || v.getUint32(offset,true)!==0x04034b50) throw Error('Đường dẫn ZIP hỏng hoặc trùng.');
    const start=offset+30+v.getUint16(offset+26,true)+v.getUint16(offset+28,true); if(start+packed>bytes.length) throw Error('Dữ liệu ZIP thiếu.');
    let data=bytes.slice(start,start+packed);
    if(method===8) { const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(); const chunks:Uint8Array[]=[]; let read=0; try { while(true) { const part=await reader.read(); if(part.done) break; read+=part.value.length; if(read>size) { await reader.cancel(); throw Error('EPUB vượt giới hạn giải nén.'); } chunks.push(part.value); } } finally { reader.releaseLock(); } data=new Uint8Array(read); let p=0; for(const chunk of chunks){data.set(chunk,p);p+=chunk.length;} }
    if(crc32(data)!==v.getUint32(at-46-nl-extra-comment+16,true)) throw Error('EPUB b? h?ng (CRC).');
    if(data.length!==size) throw Error('Kích thước tệp EPUB sai.'); files.set(name,data);
  }
  return files;
}
function xml(text:string):Document { if(/<!DOCTYPE|<!ENTITY/i.test(text)) throw Error('EPUB chứa khai báo XML không an toàn.'); const doc=new DOMParser().parseFromString(text,'application/xml'); if(doc.querySelector('parsererror')) throw Error('XML EPUB hỏng.'); return doc; }
function elements(doc:Document|Element,name:string):Element[]{ return Array.from(doc.getElementsByTagNameNS('*',name)); }
export async function parseEpub(bytes:Uint8Array):Promise<LibraryBook> {
  const files=await unzipEpub(bytes), text=(path:string)=>{const data=files.get(path);if(!data)throw Error('EPUB thiếu tệp: '+path);return new TextDecoder().decode(data);};
  if(text('mimetype').trim()!=='application/epub+zip') throw Error('Không phải EPUB.');
  if(files.has('META-INF/encryption.xml')) throw Error('EPUB có DRM hoặc mã hóa không được hỗ trợ.');
  const root=elements(xml(text('META-INF/container.xml')),'rootfile')[0]?.getAttribute('full-path'); if(!root) throw Error('EPUB thiếu package.'); safePath('',root);
  const opf=xml(text(root)), items=new Map(elements(opf,'item').map(el=>[el.getAttribute('id'),el]));
  const nav=elements(opf,'item').find(el=>el.getAttribute('properties')?.split(/\s/).includes('nav'));
  const toc=new Map<string,string>();
  if(nav) { const path=safePath(root,nav.getAttribute('href')||''); const doc=xml(text(path)); for(const a of elements(doc,'a')) { const href=a.getAttribute('href'); if(href && a.textContent?.trim()) toc.set(safePath(path,href),a.textContent.trim().slice(0,200)); } }
  const ncx=elements(opf,'item').find(el=>el.getAttribute('media-type')==='application/x-dtbncx+xml');
  if(!nav && ncx){const path=safePath(root,ncx.getAttribute('href')||'');for(const point of elements(xml(text(path)),'navPoint')){const href=elements(point,'content')[0]?.getAttribute('src');if(href)toc.set(safePath(path,href),elements(point,'text')[0]?.textContent?.trim().slice(0,200)||'Chapter');}}
  const chapters:BookChapter[]=[];
  for(const ref of elements(opf,'itemref')) { if(ref.getAttribute('linear')==='no')continue; const item=items.get(ref.getAttribute('idref'));if(!item)throw Error('EPUB spine thiếu chương.'); if(!['application/xhtml+xml','text/html'].includes(item.getAttribute('media-type')||''))continue;
    const path=safePath(root,item.getAttribute('href')||''), doc=xml(text(path));
    for(const el of Array.from(doc.querySelectorAll('script,style,iframe,object,embed,svg,math,form,template,head')))el.remove();
    const body=elements(doc,'body')[0]||doc.documentElement;
    const paragraphs=Array.from(body.querySelectorAll('h1,h2,h3,h4,p,li,blockquote,pre')).filter(el=>!el.parentElement?.closest('p,li,blockquote,pre')).map(el=>el.textContent?.replace(/\s+/g,' ').trim()||'').filter(Boolean);
    if(!paragraphs.length && body.textContent?.trim()) paragraphs.push(body.textContent.replace(/\s+/g,' ').trim());
    const title=toc.get(path)||body.querySelector('h1,h2,h3')?.textContent?.trim().slice(0,200)||`Chapter ${chapters.length+1}`;
    if(paragraphs[0]===title && paragraphs.length>1)paragraphs.shift();
    if(paragraphs.length)chapters.push({id:path,title,paragraphs});
  }
  if(!chapters.length)throw Error('EPUB không có chương đọc được.');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(bytes).buffer))).map(n=>n.toString(16).padStart(2,'0')).join('');
  let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
  const book:LibraryBook={originalBase64:btoa(binary),id:'epub-'+hash,title:elements(opf,'title')[0]?.textContent?.trim().slice(0,200)||'Imported EPUB',author:elements(opf,'creator')[0]?.textContent?.trim().slice(0,200)||'Unknown author',chapters,source:'Tệp do bạn nhập',license:'Quyền sử dụng do người nhập chịu trách nhiệm',imported:true};
  if(JSON.stringify(book).length>48*1024*1024)throw Error('Nội dung EPUB quá lớn để lưu an toàn. Chọn sách nhỏ hơn.');
  return book;
}
export interface BookReading { chapter:number; paragraph:number; bookmarks:{chapter:number;paragraph:number}[]; size:number; theme:'light'|'sepia'|'dark'; font:'serif'|'sans-serif' }
export const defaultReading:BookReading={chapter:0,paragraph:0,bookmarks:[],size:20,theme:'light',font:'serif'};
function database():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const req=indexedDB.open('englishflow.books',1);req.onupgradeneeded=()=>{req.result.createObjectStore('books',{keyPath:'id'});req.result.createObjectStore('reading');};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('Không mở được bộ nhớ sách.'));});}
export async function bookStorage<T>(store:'books'|'reading',action:'getAll'|'get'|'put'|'delete',value?:unknown,key?:string):Promise<T>{const db=await database();try{return await new Promise<T>((resolve,reject)=>{const tx=db.transaction(store,action==='get'||action==='getAll'?'readonly':'readwrite'),s=tx.objectStore(store);const req=action==='getAll'?s.getAll():action==='get'?s.get(key!):action==='delete'?s.delete(key!):key?s.put(value,key):s.put(value);tx.oncomplete=()=>resolve(req.result as T);tx.onerror=()=>reject(Error('Không lưu được sách. Bộ nhớ có thể đã đầy.'));tx.onabort=()=>reject(Error('Không lưu được sách.'));});}finally{db.close();}}
export async function exportBookLibrary(){const books=await bookStorage<LibraryBook[]>('books','getAll');const db=await database();try{const reading=await new Promise<unknown[]>((resolve,reject)=>{const tx=db.transaction('reading'),s=tx.objectStore('reading'),out:unknown[]=[];const r=s.openCursor();r.onsuccess=()=>{const c=r.result;if(c){out.push([c.key,c.value]);c.continue();}};tx.oncomplete=()=>resolve(out);tx.onerror=()=>reject(tx.error);});return{version:1,books,reading};}finally{db.close();}}
export async function restoreBookLibrary(value:unknown){const v=value as Awaited<ReturnType<typeof exportBookLibrary>>;if(v?.version!==1||!Array.isArray(v.books)||!Array.isArray(v.reading)||JSON.stringify(v).length>64*1024*1024)throw Error('Bản sao sách không hợp lệ.');for(const b of v.books){if(!/^epub-[a-f0-9]{64}$/.test(b.id)||typeof b.title!=='string'||typeof b.author!=='string'||typeof b.license!=='string'||typeof b.source!=='string'||(b.originalBase64!==undefined&&(typeof b.originalBase64!=='string'||b.originalBase64.length>33554432||!/^[A-Za-z0-9+/]*={0,2}$/.test(b.originalBase64)))||!Array.isArray(b.chapters)||!b.chapters.length||b.chapters.length>1500||b.chapters.some(c=>typeof c.id!=='string'||typeof c.title!=='string'||!Array.isArray(c.paragraphs)||c.paragraphs.some(p=>typeof p!=='string')))throw Error('Dữ liệu sách không hợp lệ.');}for(const r of v.reading){if(!Array.isArray(r)||typeof r[0]!=='string'||!validReading(r[1]))throw Error('Vị trí sách không hợp lệ.');}const db=await database();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(['books','reading'],'readwrite');for(const b of v.books)tx.objectStore('books').put(b);for(const r of v.reading as [string,BookReading][])tx.objectStore('reading').put(r[1],r[0]);tx.oncomplete=()=>resolve();tx.onabort=()=>reject(Error('Không khôi phục được sách.'));tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
export function validReading(v:unknown):v is BookReading {const r=v as BookReading;return !!r&&Number.isInteger(r.chapter)&&r.chapter>=0&&Number.isInteger(r.paragraph)&&r.paragraph>=0&&[16,18,20,22,24,28].includes(r.size)&&['light','sepia','dark'].includes(r.theme)&&['serif','sans-serif'].includes(r.font)&&Array.isArray(r.bookmarks)&&r.bookmarks.length<=1000&&r.bookmarks.every(b=>Number.isInteger(b.chapter)&&b.chapter>=0&&Number.isInteger(b.paragraph)&&b.paragraph>=0);}
