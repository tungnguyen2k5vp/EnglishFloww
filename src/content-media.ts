import { useEffect, useState } from "react";
import { assemblePack, inspectPack, packFileKey, sha256, type PackManifest } from "./media-pack";
import { audioAssets, photoAssets } from "./curated-content";
import published from "../public/content/media-packs.json";

let database: Promise<IDBDatabase> | undefined;
function db() {
  return database ??= new Promise<IDBDatabase>((resolve,reject) => {
    const request=indexedDB.open("englishflow-media",1);
    request.onupgradeneeded=()=>{ request.result.createObjectStore("files"); request.result.createObjectStore("packs"); };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>{database=undefined;reject(Error("Không mở được bộ nhớ học liệu."));};
  });
}
export async function installedMediaPacks():Promise<PackManifest[]> {
  const database=await db();return new Promise((resolve,reject)=>{const r=database.transaction("packs").objectStore("packs").getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
}
export async function installMediaPack(file:Blob,signal:AbortSignal,onProgress:(n:number)=>void) {
  const {manifest,offset}=await inspectPack(file), database=await db();
  const personal=manifest.id==="personal-photos"&&manifest.files.every(f=>f.id.startsWith("user-"));
  const released=(published.packs as {id:string;version:number;fingerprint?:string}[]).find(p=>p.id===manifest.id);
  if(!personal&&(!released||released.version!==manifest.version||released.fingerprint!==await sha256(new Blob([packFileKey(manifest.files)]))))throw Error("Gói không khớp danh mục đã phát hành. Hãy cập nhật ứng dụng hoặc chọn gói đúng phiên bản.");
  const prior=(await installedMediaPacks()).find(p=>p.id===manifest.id);
  if(!personal&&prior&&prior.version>manifest.version)throw Error("Thiết bị đã có phiên bản gói mới hơn. Gói cũ chưa được cài.");
  signal.throwIfAborted();
  // ponytail: materialize native content URIs up to 80 MB once; stream larger packs when the release catalog requires them.
  const payload=window.EnglishFlowDevice&&file instanceof File&&file.size<=80_000_000?new Blob([await file.arrayBuffer()]):file;
  signal.throwIfAborted();
  const blobs:Blob[]=[];let cursor=offset;
  for(let i=0;i<manifest.files.length;i++){
    signal.throwIfAborted();const f=manifest.files[i],blob=payload.slice(cursor,cursor+f.bytes,f.mime);cursor+=f.bytes;
    const trusted=photoAssets.get(f.id)??audioAssets.get(f.id);
    if(f.id.startsWith("user-")){
      if(f.id!=="user-"+f.sha256||f.path!=="/user-media/"+f.id+".webp"||f.mime!=="image/webp")throw Error("Ảnh cá nhân không khớp mã nội dung.");
    }else if(!trusted||trusted.sha256!==f.sha256||trusted.path!==f.path)throw Error("Gói không khớp danh mục đã phát hành. Hãy cập nhật ứng dụng trước.");
    if(await sha256(blob)!==f.sha256)throw Error("Tệp bị hỏng: "+f.path+". Gói hiện có được giữ nguyên.");
    blobs.push(blob);onProgress(Math.round(90*(i+1)/manifest.files.length));
  }
  signal.throwIfAborted();
  await new Promise<void>((resolve,reject)=>{
    const tx=database.transaction(["files","packs"],"readwrite"),abort=()=>tx.abort();signal.addEventListener("abort",abort,{once:true});
    manifest.files.forEach((f,i)=>{tx.objectStore("files").put(blobs[i],f.id);if(f.path!==f.id)tx.objectStore("files").put({ref:f.id},f.path);});
    tx.objectStore("packs").put(manifest,manifest.id);
    tx.oncomplete=()=>{signal.removeEventListener("abort",abort);resolve();};tx.onabort=tx.onerror=()=>{signal.removeEventListener("abort",abort);reject(Error("Chưa cài gói. Bộ nhớ đầy hoặc thao tác bị hủy; dữ liệu trước đó vẫn nguyên."));};
  });
  onProgress(100);window.dispatchEvent(new Event("englishflow-media-changed"));return manifest;
}
export async function exportPersonalPhotos(ids:string[]) {
  const unique=[...new Set(ids.filter(id=>id.startsWith("user-")))],files:Blob[]=[],manifest:PackManifest={format:"englishflow-media-1",id:"personal-photos",version:Date.now(),title:"Ảnh từ vựng cá nhân",files:[]};
  if(!unique.length)throw Error("Chưa có ảnh cá nhân để xuất.");
  for(const id of unique){const blob=await mediaBlob(id);if(!blob)throw Error("Thiếu ảnh cá nhân trên thiết bị: "+id);files.push(blob);manifest.files.push({id,path:"/user-media/"+id+".webp",mime:blob.type||"image/webp",bytes:blob.size,sha256:await sha256(blob)});}
  return assemblePack(manifest,files);
}
export async function mediaBlob(id:string): Promise<Blob | undefined> {
  const database=await db();
  const value=await new Promise<Blob|{ref:string}|undefined>((resolve,reject)=>{const request=database.transaction("files").objectStore("files").get(id); request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error);});
  const blob=value instanceof Blob?value:value?.ref&&value.ref!==id?await mediaBlob(value.ref):undefined;
  const current=photoAssets.get(id)??audioAssets.get(id);
  if(blob&&current&&(blob.size!==current.bytes||await sha256(blob)!==current.sha256))return undefined;
  return blob;
}
export async function savePersonalPhoto(file:File) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size>8_000_000) throw Error("Chọn ảnh JPG, PNG hoặc WebP dưới 8 MB.");
  const bitmap=await createImageBitmap(file);
  try {
    if (bitmap.width*bitmap.height>40_000_000) throw Error("Ảnh quá lớn. Hãy chọn ảnh dưới 40 megapixel.");
    const ratio=Math.min(1,800/Math.max(bitmap.width,bitmap.height)), canvas=document.createElement("canvas");
    canvas.width=Math.round(bitmap.width*ratio); canvas.height=Math.round(bitmap.height*ratio);
    canvas.getContext("2d")!.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Không xử lý được ảnh.")),"image/webp",0.82));
    const id="user-"+[...new Uint8Array(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer()))].map(b=>b.toString(16).padStart(2,"0")).join("");
    const database=await db();
    await new Promise<void>((resolve,reject)=>{const tx=database.transaction("files","readwrite");tx.objectStore("files").put(blob,id);tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(Error("Không lưu được ảnh. Hãy kiểm tra dung lượng."));});
    window.dispatchEvent(new Event("englishflow-media-changed"));
    return id;
  } finally { bitmap.close(); }
}
export function useMediaPath(id:string | undefined, fallback="") {
  const [src,setSrc]=useState(fallback), [version,setVersion]=useState(0);
  useEffect(()=>{const changed=()=>setVersion(n=>n+1);window.addEventListener("englishflow-media-changed",changed);return()=>window.removeEventListener("englishflow-media-changed",changed);},[]);
  useEffect(()=>{
    let active=true, url="";setSrc(fallback);
    if(id) mediaBlob(id).then(blob=>{if(active&&blob){url=URL.createObjectURL(blob);setSrc(url);}}).catch(()=>{});
    return()=>{active=false;if(url)URL.revokeObjectURL(url);};
  },[id,fallback,version]);
  return src;
}
