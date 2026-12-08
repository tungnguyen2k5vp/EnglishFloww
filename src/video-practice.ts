import type {MediaLesson,Segment} from './model.ts';
export type VideoMode='subtitles'|'choose'|'write';
export type VideoDifficulty='Beginner'|'Intermediate'|'Advanced'|'Expert';
export const videoDifficulties:VideoDifficulty[]=['Beginner','Intermediate','Advanced','Expert'];
export interface VideoBlank {id:string;word:string;start:number;end:number;options:string[]}
export interface VideoExercise {id:string;segmentIndex:number;start:number;end:number;en:string;vi:string;blanks:VideoBlank[]}
const stop=new Set('the a an and or but so if to of in on at by for from with as is are was were be been being am do does did have has had i you he she it we they me him her us them my your his its our their this that these those not no yes can could will would shall should may might must here there what when where who why how thanks anna marsha genie pete jonathan'.split(' '));
export function normalizeVideoAnswer(text:string){return text.normalize('NFKC').replace(/[’‘]/g,"'").trim().toLowerCase();}
export function segmentId(lessonId:string,index:number,segment:Segment){return `${lessonId}:${index}:${segment.start.toFixed(3)}-${segment.end.toFixed(3)}`;}
const words=(text:string)=>Array.from(text.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)*/g)).map(m=>({word:m[0],start:m.index!,end:m.index!+m[0].length}));
const hash=(text:string)=>Array.from(text).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,7);
export function videoExercises(lesson:MediaLesson,difficulty:VideoDifficulty):VideoExercise[]{
 const level=videoDifficulties.indexOf(difficulty);if(level<0)throw Error('Độ khó không hợp lệ.');
 const pool=[...new Set(lesson.segments.flatMap(s=>words(s.en).filter(w=>w.word.length>=4&&!stop.has(w.word.toLowerCase())).map(w=>w.word.toLowerCase())))];
 return lesson.segments.map((s,index)=>{
  if(!Number.isFinite(s.start)||!Number.isFinite(s.end)||s.start<0||s.end<=s.start)throw Error('Mốc thời gian video không hợp lệ.');
  const id=segmentId(lesson.id,index,s), candidates=words(s.en).filter(w=>w.word.length>=4&&!stop.has(w.word.toLowerCase())&&s.en[w.end]!==':');
  const unique=candidates.filter((w,i)=>candidates.findIndex(v=>normalizeVideoAnswer(v.word)===normalizeVideoAnswer(w.word))===i);
  const selected=unique.sort((a,b)=>b.word.length-a.word.length||a.start-b.start).slice(0,[1,2,3,4][level]).sort((a,b)=>a.start-b.start);
  return{id,segmentIndex:index,start:s.start,end:s.end,en:s.en,vi:s.vi,blanks:selected.map((w,i)=>{
   const alternatives=pool.filter(p=>normalizeVideoAnswer(p)!==normalizeVideoAnswer(w.word)).sort((a,b)=>(hash(id+a)-hash(id+b))||a.localeCompare(b)).slice(0,[2,3,4,5][level]);
   const options=[w.word,...alternatives].sort((a,b)=>(hash(id+i+a)-hash(id+i+b))||a.localeCompare(b));
   return{id:id+':'+w.start,...w,options};
  })};
 }).filter(s=>s.blanks.length>0);
}
export interface VideoSession {lessonId:string;mode:VideoMode;difficulty:VideoDifficulty;time:number;active:number;answers:Record<string,string>;checked:string[];startedAt:number;updatedAt?:number;completedAt?:number;translation:boolean;follow:boolean}
export interface VideoPracticeState {version:1;sessions:Record<string,VideoSession>;history:{id:string;lessonId:string;mode:VideoMode;difficulty:VideoDifficulty;correct:number;total:number;completedAt:number}[];watched:Record<string,number>}
const STORAGE='englishflow.video-practice.v1';
export const emptyVideoState=():VideoPracticeState=>({version:1,sessions:{},history:[],watched:{}});
export function videoSessionKey(id:string,mode:VideoMode,difficulty:VideoDifficulty){return id+'|'+mode+'|'+difficulty;}
export function newVideoSession(lessonId:string,mode:VideoMode,difficulty:VideoDifficulty):VideoSession{return{lessonId,mode,difficulty,time:0,active:0,answers:{},checked:[],startedAt:Date.now(),translation:true,follow:true};}
const finite=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const mode=(v:unknown)=>['subtitles','choose','write'].includes(v as string);
export function validateVideoState(value:unknown):value is VideoPracticeState{
 const v=value as VideoPracticeState;if(!v||v.version!==1||!v.sessions||typeof v.sessions!=='object'||Array.isArray(v.sessions)||!v.watched||typeof v.watched!=='object'||Array.isArray(v.watched)||!Array.isArray(v.history)||v.history.length>200||Object.keys(v.sessions).length>300||Object.keys(v.watched).length>300||JSON.stringify(v).length>3000000)return false;
 if(!Object.entries(v.watched).every(([id,time])=>id.length<200&&finite(time)))return false;
 if(!Object.entries(v.sessions).every(([key,s])=>s&&typeof s.lessonId==='string'&&s.lessonId.length<200&&mode(s.mode)&&videoDifficulties.includes(s.difficulty)&&key===videoSessionKey(s.lessonId,s.mode,s.difficulty)&&finite(s.time)&&Number.isInteger(s.active)&&s.active>=0&&s.active<10000&&finite(s.startedAt)&&(s.completedAt===undefined||finite(s.completedAt))&&typeof s.translation==='boolean'&&typeof s.follow==='boolean'&&s.answers&&typeof s.answers==='object'&&!Array.isArray(s.answers)&&Object.entries(s.answers).length<=10000&&Object.entries(s.answers).every(([id,a])=>id.length<400&&typeof a==='string'&&a.length<=100)&&Array.isArray(s.checked)&&s.checked.length<=2000&&s.checked.every(id=>typeof id==='string'&&id.length<400)))return false;
 return v.history.every(h=>h&&typeof h.id==='string'&&h.id.length<400&&typeof h.lessonId==='string'&&h.lessonId.length<200&&mode(h.mode)&&videoDifficulties.includes(h.difficulty)&&Number.isInteger(h.correct)&&Number.isInteger(h.total)&&h.correct>=0&&h.total>0&&h.correct<=h.total&&h.total<=10000&&finite(h.completedAt));
}
export function loadVideoPractice():VideoPracticeState {try{const raw=localStorage.getItem(STORAGE);if(!raw)return emptyVideoState();const parsed:unknown=JSON.parse(raw);if(!validateVideoState(parsed))throw Error('Phiên học video cũ không hợp lệ. Bản gốc được giữ nguyên trong bộ nhớ để khôi phục.');return parsed;}catch(error){if(error instanceof SyntaxError)throw Error('Dữ liệu video cũ bị lỗi. Bản gốc được giữ nguyên để khôi phục.');throw error;}}
export function saveVideoPractice(state:VideoPracticeState){if(!validateVideoState(state))throw Error('Dữ liệu phiên video không hợp lệ.');try{localStorage.setItem(STORAGE,JSON.stringify(state));}catch{throw Error('Không lưu được phiên video. Kiểm tra dung lượng bộ nhớ và thử lại.');}}
export function exportVideoPractice(){return loadVideoPractice();}
export function restoreVideoPractice(value:unknown){if(!validateVideoState(value))throw Error('Bản sao phiên video không hợp lệ.');saveVideoPractice(value);}
export function gradeVideo(exercises:VideoExercise[],answers:Record<string,string>){const total=exercises.reduce((n,s)=>n+s.blanks.length,0),correct=exercises.reduce((n,s)=>n+s.blanks.filter(b=>normalizeVideoAnswer(answers[b.id]??'')===normalizeVideoAnswer(b.word)).length,0);return{correct,total,percent:total?Math.round(correct/total*100):0};}
