export type ExamSkill = "Reading" | "Listening" | "Writing" | "Speaking";
export type ExamQuestion = { id:string; type:"choice"|"tfng"|"ynng"|"matching"|"completion"|"writing"|"speaking"; prompt:string; options?:string[]; acceptedAnswers:string[]; explanation:string; wordLimit?:number; minimumWords?:number; reference?:string };
export type ExamSection = { id:string; title:string; passage:string; audio?:string; audioKind?:string; audioSeconds?:number; sourceId?:string; questions:ExamQuestion[] };
export type Exam = { id:string; title:string; skill:ExamSkill; mode:"mini"|"full"|"full-draft"|"mock"; variant:"Academic"|"General Training"|"Both"; seconds:number; sections:ExamSection[]; note:string; license:string; sources?:{title:string;url:string}[] };
export type ExamAttempt = { id:string; testId:string; startedAt:number; deadline:number; answers:Record<string,string>; flags:string[]; position:number; submittedAt?:number; timedOut?:boolean };
export type MockRun = { startedAt:number; testIds:string[]; manualScores?:Record<string,number> };
export type ExamStorage = { version:1; attempts:ExamAttempt[]; mock?:MockRun };
export const IELTS_STORAGE_KEY="englishflow.ielts.v1";
export const examQuestions=(exam:Exam)=>exam.sections.flatMap(section=>section.questions);
export const remainingSeconds=(attempt:ExamAttempt,now=Date.now())=>Math.max(0,Math.ceil((attempt.deadline-(attempt.submittedAt??now))/1000));
export const normalizeExamAnswer=(value:string)=>value.normalize("NFKC").trim().toLocaleLowerCase("en").replace(/[‘’]/g,"'").replace(/\s+/g," ");
export const examWordCount=(value:string)=>value.trim()?value.trim().split(/\s+/u).length:0;
export function correctExamAnswer(question:ExamQuestion,value:string) {
  if(question.type==="writing"||question.type==="speaking")return null;
  if(question.wordLimit&&examWordCount(value)>question.wordLimit)return false;
  return question.acceptedAnswers.some(answer=>normalizeExamAnswer(answer)===normalizeExamAnswer(value));
}
export function beginExam(exam:Exam,now=Date.now()):ExamAttempt {
  return {id:globalThis.crypto?.randomUUID?.()??`${now}-${Math.random().toString(36).slice(2)}`,testId:exam.id,startedAt:now,deadline:now+exam.seconds*1000,answers:{},flags:[],position:0};
}
export function answerExam(attempt:ExamAttempt,questionId:string,value:string,now=Date.now()):ExamAttempt {
  if(attempt.submittedAt!==undefined||now>=attempt.deadline)return attempt;
  return {...attempt,answers:{...attempt.answers,[questionId]:value.slice(0,100000)}};
}
export function submitExam(attempt:ExamAttempt,now=Date.now()):ExamAttempt {
  if(attempt.submittedAt!==undefined)return attempt;
  return {...attempt,submittedAt:Math.min(now,attempt.deadline),timedOut:now>=attempt.deadline};
}
export function latestMockSubmission(storage:ExamStorage,testId:string) {
  const mock=storage.mock;
  if(!mock?.testIds.includes(testId))return undefined;
  return storage.attempts.filter(a=>a.testId===testId&&a.startedAt>=mock.startedAt&&a.submittedAt!==undefined).sort((a,b)=>b.startedAt-a.startedAt)[0];
}
export function validateIeltsStorage(value:unknown):ExamStorage {
  if(!value||typeof value!=="object"||(value as ExamStorage).version!==1||!Array.isArray((value as ExamStorage).attempts))throw Error("Dữ liệu IELTS không hợp lệ.");
  const data=value as ExamStorage;
  if(data.mock!==undefined){
    const mock=data.mock;
    const scores=mock?.manualScores;
    if(!mock||!Number.isFinite(mock.startedAt)||mock.startedAt<0||!Array.isArray(mock.testIds)||mock.testIds.length!==4||new Set(mock.testIds).size!==4||mock.testIds.some(id=>typeof id!=="string"||!id||id.length>100)||scores!==undefined&&(!scores||typeof scores!=="object"||Array.isArray(scores)||Object.keys(scores).length>1000||Object.entries(scores).some(([id,score])=>!id||id.length>100||!Number.isInteger(score)||score<0||score>10)))throw Error("Tiến độ mock IELTS không hợp lệ.");
  }
  if(data.attempts.length>1000)throw Error("Bản sao IELTS vượt quá 1000 lượt làm.");
  const ids=new Set<string>();
  for(const a of data.attempts){
    if(!a||typeof a.id!=="string"||ids.has(a.id)||typeof a.testId!=="string"||!Number.isFinite(a.startedAt)||!Number.isFinite(a.deadline)||a.deadline<a.startedAt||!Number.isInteger(a.position)||a.position<0||!a.answers||typeof a.answers!=="object"||Array.isArray(a.answers)||Object.values(a.answers).some(v=>typeof v!=="string"||v.length>100000)||!Array.isArray(a.flags)||a.flags.some(v=>typeof v!=="string")||(a.submittedAt!==undefined&&(!Number.isFinite(a.submittedAt)||a.submittedAt<a.startedAt||a.submittedAt>a.deadline)))throw Error("Lượt làm IELTS không hợp lệ; dữ liệu cũ được giữ nguyên.");
    ids.add(a.id);
  }
  return data;
}
export function readIeltsStorage():ExamStorage {
  const raw=localStorage.getItem(IELTS_STORAGE_KEY);
  return raw?validateIeltsStorage(JSON.parse(raw)):{version:1,attempts:[]};
}
export function writeIeltsStorage(data:ExamStorage) {
  localStorage.setItem(IELTS_STORAGE_KEY,JSON.stringify(validateIeltsStorage(data)));
  window.dispatchEvent(new Event("englishflow-ielts-changed"));
}
export const exportIeltsStorage=readIeltsStorage;
export function importIeltsStorage(value:unknown) {writeIeltsStorage(validateIeltsStorage(value));}
export function resetIeltsStorage(){localStorage.removeItem(IELTS_STORAGE_KEY);window.dispatchEvent(new Event("englishflow-ielts-changed"));}
function recordingDatabase():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const request=indexedDB.open("englishflow-ielts-recordings",1);request.onupgradeneeded=()=>request.result.createObjectStore("recordings");request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(Error("Không mở được bộ nhớ bản ghi."));});}
export async function saveIeltsRecording(key:string,blob:Blob){const db=await recordingDatabase();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction("recordings","readwrite");tx.objectStore("recordings").put(blob,key);tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(Error("Không lưu được bản ghi; hãy tải bản ghi trước khi thoát."));});}finally{db.close();}}
export async function readIeltsRecording(key:string):Promise<Blob|undefined>{const db=await recordingDatabase();try{return await new Promise((resolve,reject)=>{const r=db.transaction("recordings").objectStore("recordings").get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}}
