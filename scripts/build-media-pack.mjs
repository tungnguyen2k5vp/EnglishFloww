import { readFile, writeFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { packFileKey } from "../src/media-pack.ts";
let previous=[];
try{previous=JSON.parse(await readFile("public/content/media-packs.json","utf8")).packs;}catch(e){if(e.code!=="ENOENT")throw e;}
const photos=JSON.parse(await readFile("public/content/photo-manifest.json","utf8")).assets;
const audio=JSON.parse(await readFile("public/content/audio-manifest.json","utf8")).assets;
await mkdir("releases",{recursive:true});
const all=[...photos,...audio],starter=all.filter(f=>!f.path.startsWith('/optional-media/'));
const groups=new Map([["starter",starter]]);
for(const file of all.filter(f=>f.path.startsWith('/optional-media/'))){const batch=file.batch;if(!/^[a-z0-9-]+$/.test(batch))throw Error('Missing media batch: '+file.id);if(!groups.has(batch))groups.set(batch,[]);groups.get(batch).push(file);}
const packs=[];
for(const [batch,entries] of groups){
 const files=[];
 for(const f of entries){const bytes=await readFile("public"+f.path);if(bytes.length!==f.bytes||createHash("sha256").update(bytes).digest("hex")!==f.sha256)throw Error("Changed media: "+f.path);files.push(bytes);}
 const manifest={format:"englishflow-media-1",id:batch==="starter"?"starter-2026-12":"englishflow-"+batch,version:1,title:batch==="starter"?"EnglishFlow · Ảnh và audio khởi đầu":batch==="next"?"EnglishFlow · Gia đình, trang phục, động vật, thể thao và bếp":"EnglishFlow · "+batch,files:entries.map(f=>({id:f.id,path:f.path,bytes:f.bytes,sha256:f.sha256,mime:f.path.endsWith(".webp")?"image/webp":f.path.endsWith(".mp4")?"video/mp4":"audio/mpeg"}))};
 const fingerprint=createHash("sha256").update(packFileKey(manifest.files)).digest("hex"),prior=previous.find(p=>p.id===manifest.id);
 if(prior)manifest.version=prior.version+Number(prior.fingerprint!==fingerprint);
 const header=Buffer.from(JSON.stringify(manifest)),length=Buffer.alloc(4);length.writeUInt32LE(header.length);
 const output="releases/EnglishFlow-"+(batch==="starter"?"Starter":batch)+"-v"+manifest.version+".efpack";
 await writeFile(output,Buffer.concat([length,header,...files]));
 packs.push({id:manifest.id,version:manifest.version,fingerprint,title:manifest.title,file:output.split('/').at(-1),files:files.length,bytes:files.reduce((n,b)=>n+b.length,4+header.length)});
 console.log(output,entries.length,"files;",files.reduce((n,b)=>n+b.length,0),"media bytes");
}
await writeFile("public/content/starter-files.json",JSON.stringify({version:1,files:starter.map(f=>f.path)})+"\n");
await writeFile("public/content/media-packs.json",JSON.stringify({version:1,packs},null,2)+"\n");
