import type {Exam} from "./ielts-exam";

export type ContentPack={format:"englishflow-content-pack";schemaVersion:1;manifest:{id:string;version:number;title:string;contentHash:string;source:{id:string;title:string;url:string;license:string;rightsStatus:"VERIFIED_OPEN"|"DECLARED_IN_SOURCE";commercialAllowed:true};review:{status:"APPROVED";reviewer:string;note:string;reviewedAt:string};technicalFixture:boolean};tests:Exam[];media:{path:string;mime:string;sha256:string;data:string}[]};
export type PackStore={version:1;packs:ContentPack[];active:Record<string,number|null>;receipts:{id:string;packId:string;version:number;action:string;at:string}[]};
export const CONTENT_PACK_KEY="englishflow.ielts-content-packs.v1";
export const canonical=(value:unknown):string=>JSON.stringify(value,(_key,item:unknown)=>item&&typeof item==="object"&&!Array.isArray(item)?Object.fromEntries(Object.entries(item).sort(([a],[b])=>a<b?-1:a>b?1:0)):item);
export async function contentHash(value:unknown){return bytesHash(new TextEncoder().encode(canonical(value)));}
async function bytesHash(bytes:Uint8Array){return [...new Uint8Array(await crypto.subtle.digest("SHA-256",new Uint8Array(bytes).buffer))].map(v=>v.toString(16).padStart(2,"0")).join("");}
const text=(v:unknown,max=200)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
const slug=(v:unknown)=>typeof v==="string"&&/^[a-z0-9][a-z0-9-]{0,39}$/.test(v);
const hash=(v:unknown)=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const fail=(message:string):never=>{throw Error(message);};
export async function validateContentPack(value:unknown):Promise<ContentPack>{
 if(!value||typeof value!=="object"||new TextEncoder().encode(JSON.stringify(value)).length>2_000_000)fail("Gói phải là JSON dưới 2 MB.");
 const p=value as ContentPack,m=p.manifest,s=m?.source,r=m?.review;
 if(p.format!=="englishflow-content-pack"||p.schemaVersion!==1||!m||!slug(m.id)||!Number.isInteger(m.version)||m.version<1||m.version>999999||!text(m.title)||!hash(m.contentHash)||typeof m.technicalFixture!=="boolean")fail("Manifest hoặc phiên bản gói không hợp lệ.");
 if(!s||!text(s.id)||!text(s.title)||!text(s.license)||!["VERIFIED_OPEN","DECLARED_IN_SOURCE"].includes(s.rightsStatus)||s.commercialAllowed!==true)fail("Thiếu nguồn hoặc quyền sử dụng đã xác nhận.");
 let url:URL;try{url=new URL(s.url);}catch{fail("URL nguồn không hợp lệ.");}if((url!.protocol!=="https:"&&!/^urn:tungos:education:[a-f0-9]{16}$/.test(s.url))||url!.username||url!.password)fail("Nguồn cần URL HTTPS không chứa thông tin đăng nhập.");
 if(!r||r.status!=="APPROVED"||!text(r.reviewer,100)||!text(r.note,2000)||r.note.trim().length<10||!Number.isFinite(Date.parse(r.reviewedAt)))fail("Gói cần người duyệt, ghi chú và thời điểm duyệt.");
 if(!Array.isArray(p.tests)||!p.tests.length||p.tests.length>20||!Array.isArray(p.media)||p.media.length>20)fail("Gói cần 1–20 đề và tối đa 20 tệp audio.");
 const mediaPaths=new Set<string>();
 for(const asset of p.media){
  if(!asset||!/^pack-media\/[a-z0-9][a-z0-9-]{0,60}\.(wav|mp3|ogg)$/.test(asset.path)||mediaPaths.has(asset.path)||!hash(asset.sha256)||!text(asset.data,700000)||!/^([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(asset.data))fail("Audio không hợp lệ, trùng đường dẫn hoặc quá lớn.");
  const bytes=Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0));
  const header=new TextDecoder("latin1").decode(bytes.slice(0,12));
  const format=asset.path.endsWith('.wav')?asset.mime==='audio/wav'&&header.startsWith('RIFF')&&header.slice(8,12)==='WAVE':asset.path.endsWith('.ogg')?asset.mime==='audio/ogg'&&header.startsWith('OggS'):asset.mime==='audio/mpeg'&&(header.startsWith('ID3')||bytes[0]===255&&(bytes[1]&224)===224);
  if(!bytes.length||bytes.length>500000||!format||await bytesHash(bytes)!==asset.sha256)fail("Audio sai định dạng hoặc checksum; gói chưa được nhập.");
  mediaPaths.add(asset.path);
 }
 const ids=new Set<string>();let count=0;
 for(const exam of p.tests){
  if(!exam||!slug(exam.id)||ids.has(exam.id)||!text(exam.title)||!["Reading","Listening","Writing","Speaking"].includes(exam.skill)||!["mini","full","full-draft"].includes(exam.mode)||!["Academic","General Training","Both"].includes(exam.variant)||!Number.isInteger(exam.seconds)||exam.seconds<30||exam.seconds>14400||!text(exam.note,2000)||!text(exam.license)||!Array.isArray(exam.sections)||!exam.sections.length||exam.sections.length>10)fail("Đề hoặc ID đề không hợp lệ.");
  ids.add(exam.id);
  if(exam.sources!==undefined&&(!Array.isArray(exam.sources)||exam.sources.length>20||exam.sources.some(source=>!text(source.title)||!/^https:\/\//.test(source.url)||new URL(source.url).username||new URL(source.url).password)))fail("Nguồn đề không hợp lệ.");
  for(const section of exam.sections){
   if(!section||!slug(section.id)||ids.has(section.id)||!text(section.title)||typeof section.passage!=="string"||section.passage.length>100000||exam.skill==="Reading"&&!section.passage.trim()||section.audio&&!mediaPaths.has(section.audio)||exam.skill==="Listening"&&!section.audio||!Array.isArray(section.questions)||!section.questions.length||section.questions.length>100)fail("Phần thi thiếu passage/audio hoặc cấu trúc không hợp lệ.");
   ids.add(section.id);
   for(const q of section.questions){
    count++;
    if(!q||!slug(q.id)||ids.has(q.id)||!["choice","tfng","ynng","matching","completion","writing","speaking"].includes(q.type)||!text(q.prompt,4000)||!text(q.explanation,8000)||!Array.isArray(q.acceptedAnswers)||q.acceptedAnswers.length>30||q.acceptedAnswers.some(a=>!text(a,2000))||!["writing","speaking"].includes(q.type)&&!q.acceptedAnswers.length)fail("Câu hỏi, đáp án hoặc lời giải không hợp lệ.");
    if(q.options!==undefined&&(!Array.isArray(q.options)||q.options.length<2||q.options.length>20||new Set(q.options).size!==q.options.length||q.options.some(a=>!text(a,2000))||q.acceptedAnswers.some(a=>!q.options!.includes(a))))fail("Đáp án không thuộc lựa chọn.");
    if(["choice","tfng","ynng","matching"].includes(q.type)&&!q.options)fail("Câu lựa chọn cần danh sách đáp án.");
    if(q.wordLimit!==undefined&&(!Number.isInteger(q.wordLimit)||q.wordLimit<1||q.wordLimit>1000)||q.minimumWords!==undefined&&(!Number.isInteger(q.minimumWords)||q.minimumWords<1||q.minimumWords>5000)||q.reference!==undefined&&(!text(q.reference,50000)))fail("Giới hạn từ hoặc bài tham khảo không hợp lệ.");
    ids.add(q.id);
   }
  }
 }
 if(count>500||await contentHash({tests:p.tests,media:p.media})!==m.contentHash)fail("Gói vượt 500 câu hoặc checksum nội dung không khớp.");
 return p;
}
const emptyStore=():PackStore=>({version:1,packs:[],active:{},receipts:[]});
function packDatabase():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const request=indexedDB.open(CONTENT_PACK_KEY,1);request.onupgradeneeded=()=>request.result.createObjectStore("state");request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(Error("Kh?ng m? ???c b? nh? g?i; h?y ki?m tra quy?n l?u tr?."));});}
function checkedStore(value:unknown):PackStore{
 if(value===undefined)return emptyStore();
 const data=value as PackStore;
 if(!data||data.version!==1||!Array.isArray(data.packs)||!data.active||typeof data.active!=="object"||!Array.isArray(data.receipts)||data.packs.length>30||data.receipts.length>300)fail("B? nh? g?i b? l?i. D? li?u c? ???c gi? nguy?n; h?y xu?t b?n sao tr??c khi th? l?i.");
 return data;
}
export async function readContentPacks():Promise<PackStore>{
 const db=await packDatabase();
 try{return await new Promise((resolve,reject)=>{const request=db.transaction("state").objectStore("state").get(1);request.onsuccess=()=>{try{resolve(checkedStore(request.result));}catch(error){reject(error);}};request.onerror=()=>reject(Error("Kh?ng ??c ???c g?i ?? l?u."));});}finally{db.close();}
}
export function previewContentPack(pack:ContentPack,store:PackStore){
 const prior=store.packs.find(p=>p.manifest.id===pack.manifest.id&&p.manifest.version===pack.manifest.version);
 if(prior&&canonical(prior)!==canonical(pack))fail("Xung đột: phiên bản này đã có nội dung khác. Tạo phiên bản mới; bản cũ được giữ nguyên.");
 return {replayed:!!prior,exams:pack.tests.length,questions:pack.tests.reduce((n,e)=>n+e.sections.reduce((n,s)=>n+s.questions.length,0),0),media:pack.media.length};
}
async function writeStore(store:PackStore,expected:string){
 // ponytail: 4 MB/30 retained versions; raise with a paged per-pack IndexedDB store when larger reviewed catalogs are needed.
 if(new TextEncoder().encode(JSON.stringify(store)).length>4_000_000||store.packs.length>30||store.receipts.length>300)fail("B? nh? g?i ?? ??t gi?i h?n. Xu?t b?n sao; d? li?u c? v?n nguy?n.");
 const db=await packDatabase();
 try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction("state","readwrite"),table=tx.objectStore("state"),request=table.get(1);let conflict=false;
 request.onsuccess=()=>{try{if(canonical(checkedStore(request.result))!==expected){conflict=true;tx.abort();}else table.put(store,1);}catch{tx.abort();}};
 tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(Error(conflict?"G?i ?? thay ??i ? c?a s? kh?c. T?i l?i preview tr??c khi ti?p t?c.":"Ch?a l?u ???c g?i. B? nh? ??y ho?c kh?ng kh? d?ng; d? li?u c? v?n nguy?n."));});}finally{db.close();}
 window.dispatchEvent(new Event("englishflow-content-packs-changed"));return store;
}
const receipt=(pack:ContentPack,action:string)=>({id:crypto.randomUUID(),packId:pack.manifest.id,version:pack.manifest.version,action,at:new Date().toISOString()});
export async function installContentPack(value:unknown,expected:string){
 const pack=await validateContentPack(value),store=await readContentPacks(),preview=previewContentPack(pack,store);
 if(preview.replayed)return {store,replayed:true};
 return {store:await writeStore({...store,packs:[...store.packs,pack],receipts:[...store.receipts,receipt(pack,"import")]},expected),replayed:false};
}
export async function publishContentPack(id:string,version:number|null,expected:string){
 const store=await readContentPacks(),pack=store.packs.find(p=>p.manifest.id===id&&(version===null||p.manifest.version===version));
 if(!pack)fail("Không tìm thấy phiên bản đã nhập.");
 return writeStore({...store,active:{...store.active,[id]:version},receipts:[...store.receipts,receipt(version===null?pack!:store.packs.find(p=>p.manifest.id===id&&p.manifest.version===version)!,version===null?"deactivate":"publish")]},expected);
}
export function contentPackExams(store:PackStore,activeOnly=true):Exam[]{
 return store.packs.filter(p=>!activeOnly||store.active[p.manifest.id]===p.manifest.version).flatMap(pack=>pack.tests.map(exam=>({...exam,id:`${pack.manifest.id}@${pack.manifest.version}:${exam.id}`,sections:exam.sections.map(section=>({...section,audio:section.audio?(()=>{const a=pack.media.find(a=>a.path===section.audio)!;return `data:${a.mime};base64,${a.data}`;})():undefined}))})));
}
