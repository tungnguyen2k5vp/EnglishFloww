export type PackFile={id:string;path:string;mime:string;bytes:number;sha256:string};
export type PackManifest={format:"englishflow-media-1";id:string;version:number;title:string;files:PackFile[]};
export const packFileKey=(files:PackFile[])=>JSON.stringify([...files].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).map(f=>[f.id,f.path,f.bytes,f.sha256,f.mime]));
const safeId=(v:unknown):v is string=>typeof v==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,160}$/.test(v)&&!v.includes("..")&&!v.includes("//")&&!v.split("/").some(s=>["__proto__","constructor","prototype"].includes(s));
export function validatePack(value:unknown):PackManifest {
  const v=value as PackManifest;
  if(!v||v.format!=="englishflow-media-1"||!safeId(v.id)||!Number.isSafeInteger(v.version)||v.version<1||typeof v.title!=="string"||v.title.length>200||!Array.isArray(v.files)||!v.files.length||v.files.length>5000)throw Error("Gói học liệu không đúng định dạng hoặc phiên bản.");
  let total=0;
  for(const f of v.files){
    if(!f||!safeId(f.id)||typeof f.path!=="string"||!/^\/(?:optional-media\/)?(photos|lessons|videos|user-media)\/[a-zA-Z0-9._-]+$/.test(f.path)||!['image/webp','image/jpeg','image/png','audio/mpeg','audio/wav','audio/ogg','video/mp4'].includes(f.mime)||!Number.isSafeInteger(f.bytes)||f.bytes<1||f.bytes>20_000_000||typeof f.sha256!=="string"||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error("Tệp trong gói học liệu không hợp lệ.");
    total+=f.bytes;
  }
  if(total>200_000_000||new Set(v.files.map(f=>f.id)).size!==v.files.length||new Set(v.files.map(f=>f.path)).size!==v.files.length)throw Error("Gói quá lớn hoặc chứa tệp trùng.");
  return v;
}
export async function inspectPack(file:Blob){
  if(file.size<5||file.size>202_000_000)throw Error("Gói học liệu tối đa 200 MB.");
  const length=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0,true);
  if(length<2||length>2_000_000||length+4>file.size)throw Error("Phần mô tả gói bị hỏng.");
  const manifest=validatePack(JSON.parse(await file.slice(4,length+4).text()));
  if(manifest.files.reduce((n,f)=>n+f.bytes,4+length)!==file.size)throw Error("Dung lượng gói không khớp bản kê.");
  return {manifest,offset:4+length};
}
export async function sha256(blob:Blob){return [...new Uint8Array(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer()))].map(n=>n.toString(16).padStart(2,"0")).join("");}
export function assemblePack(manifest:PackManifest,files:Blob[]){
  validatePack(manifest);
  if(files.length!==manifest.files.length||files.some((f,i)=>f.size!==manifest.files[i].bytes))throw Error("Thiếu tệp trong gói học liệu.");
  const header=new TextEncoder().encode(JSON.stringify(manifest)),size=new Uint8Array(4);new DataView(size.buffer).setUint32(0,header.length,true);
  return new Blob([size,header,...files],{type:"application/octet-stream"});
}
