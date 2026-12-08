import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {deflateRawSync} from 'node:zlib';
import {safePath,unzipEpub,validReading,defaultReading} from '../src/epub.ts';
assert.equal(safePath('OEBPS/package.opf','chapters/a.xhtml#p2'),'OEBPS/chapters/a.xhtml');
assert.equal(safePath('OEBPS/chapters/a.xhtml','../b.xhtml'),'OEBPS/b.xhtml');
for(const path of ['../../outside','https://evil/a','/a','x\\a','%2e%2e/a'])assert.throws(()=>safePath('',path));
assert(validReading(defaultReading));assert(!validReading({...defaultReading,paragraph:-1}));assert(!validReading({...defaultReading,size:400}));assert(!validReading({...defaultReading,bookmarks:[{chapter:0,paragraph:-2}]}));
await assert.rejects(unzipEpub(new Uint8Array(30)));
function crc32(bytes:Uint8Array){let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return(crc^0xffffffff)>>>0;}
function zip(name:string,body:string,method=0){const n=Buffer.from(name),data=Buffer.from(body),packed=method===8?deflateRawSync(data):data,local=Buffer.alloc(30),central=Buffer.alloc(46),end=Buffer.alloc(22);local.writeUInt32LE(0x04034b50);local.writeUInt16LE(method,8);local.writeUInt32LE(crc32(data),14);local.writeUInt32LE(packed.length,18);local.writeUInt32LE(data.length,22);local.writeUInt16LE(n.length,26);central.writeUInt32LE(0x02014b50);central.writeUInt16LE(method,10);central.writeUInt32LE(crc32(data),16);central.writeUInt32LE(packed.length,20);central.writeUInt32LE(data.length,24);central.writeUInt16LE(n.length,28);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(central.length+n.length,12);end.writeUInt32LE(local.length+n.length+packed.length,16);return new Uint8Array(Buffer.concat([local,n,packed,central,n,end]));}
for(const method of [0,8]){const archive=zip('mimetype','application/epub+zip',method);assert.equal(new TextDecoder().decode((await unzipEpub(archive)).get('mimetype')),'application/epub+zip');archive[30+'mimetype'.length]^=1;await assert.rejects(unzipEpub(archive));}
await assert.rejects(unzipEpub(zip('../evil','bad')));
const catalog=JSON.parse(await readFile(new URL('../public/books/library/catalog.json',import.meta.url),'utf8'));assert(catalog.length>=10);for(const item of catalog){const book=JSON.parse(await readFile(new URL('../public/books/library/'+item.id+'.json',import.meta.url),'utf8'));assert(book.chapters.length>=2);assert(book.chapters.reduce((n:number,c:{paragraphs:string[]})=>n+c.paragraphs.join(' ').length,0)>10000);assert(book.source.startsWith('https://www.gutenberg.org/'));assert.equal(book.chapters.length,item.chapterCount);}
console.log('EPUB ZIP bounds, traversal, CRC, stored/deflated entries, reading validation, and 10 full book catalogs passed');
