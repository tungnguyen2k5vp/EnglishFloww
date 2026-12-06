import assert from "node:assert/strict";
import { DAY, initialState, newSaved, parseVocabulary, schedule, validateState } from "../src/domain.ts";
import { advanceStudy, checkStudy, parseWordLines, startStudy, studyAction } from "../src/vocabulary-study.ts";
import { defaultVocabSettings, eligibleWords, mergeWords, queue, removeMember, toggleSuspend, vocabularyStats, weakWords } from "../src/vocabulary-library.ts";
import { contextGap, contextPrompt, evaluate, expectedAnswer, question, seeded } from "../src/vocabulary-questions.ts";
import { difficult, isDue, mastery, skillLevel } from "../src/vocabulary-scheduler.ts";
import type { AppState, Focus, StudyKind, VocabTask, Word } from "../src/model.ts";
import { words } from "../src/data.ts";

const now = Date.UTC(2026, 9, 22, 12), w = words.find(w => w.id === "habit")!, id = w.id;
const base = () => { const s = initialState(); s.vocabulary = {settings:defaultVocabSettings()}; return s; };
function begin(s:AppState, kind:StudyKind = "learn", at = now, focus?:Focus) {
  return {...s,vocabulary:{settings:s.vocabulary!.settings,session:startStudy(s,null,kind,at,[id],24,focus)}} as AppState;
}
const session = (s:AppState) => s.vocabulary!.session!;
const reload = (s:AppState) => validateState(JSON.parse(JSON.stringify(s)));
let checks = 0;
function test(name:string, fn:()=>void) { fn(); checks++; console.log("PASS",name); }
function finish(s:AppState, at:number, wrong:(t:VocabTask,i:number)=>boolean = ()=>false, hints=false) {
  for (let steps=0;steps<100;steps++) {
    const x=session(s), t=x.tasks[x.index];
    if (!t) { assert.equal(x.index,x.tasks.length); return s; }
    const answer=wrong(t,x.index) ? "incorrect" : expectedAnswer(t,x.snapshots[t.wordId]);
    if (hints && t.mode==="writing") s=studyAction(s,x.id,x.index,"hint");
    s=checkStudy(s,x.id,x.index,answer);
    assert.equal(checkStudy(s,x.id,x.index,"duplicate"),s);
    s=advanceStudy(s,x.id,x.index,false,at);
    assert.equal(advanceStudy(s,x.id,x.index,false,at),s);
  }
  throw Error("Unbounded session");
}
let successful:AppState;
test("01–02 save is NEW; clean learning commits once, copy is passive",()=>{
  const s=base(); s.saved[id]=newSaved(id,"daily",now);
  assert(eligibleWords(s,null,"learn",now).some(v=>v.id===id)); assert.equal(queue(s,null,now).due.length,0);
  successful=finish(begin(s),now);
  const c=successful.saved[id]; assert.equal(c.phase,"LEARNING"); assert.equal(c.repetitions,0);assert.equal(c.due,now+600000);
  assert.equal(c.skills?.spelling,undefined,"Echoing a word immediately after seeing the answer is not independent recall");assert.equal(c.skills?.meaningRecall,undefined);
  assert.equal(successful.events.length,1);assert.equal(successful.events[0].vocab?.rating,3);
  const clean = finish(begin(base(),"learn",now,"flashcard"),now);
  assert.equal(clean.events[0].vocab?.rating,4);assert.equal(clean.saved[id].skills?.meaningRecall?.hits,1);
  assert.deepEqual(reload(successful),JSON.parse(JSON.stringify(successful)));
});
test("03–05 recognition and spelling diverge; correct retry cannot promote; errors terminate",()=>{
  const s=finish(begin(base()),now,t=>t.mode==="writing"&&!t.retry);
  assert.equal(s.saved[id].skills?.recognition?.hits,1);assert.equal(s.saved[id].skills?.spelling?.hits,0);
  assert.equal(s.events[0].vocab?.rating,1);assert.equal(s.events[0].vocab?.recovered,1);
  assert.equal(s.events[0].correct,false);assert(session(s).tasks.some(t=>t.retry&&t.mode!=="writing"));
  const failed=finish(begin(base()),now,()=>true);assert.equal(failed.events.length,1);assert(session(failed).tasks.filter(t=>t.retry).length<=2);assert.equal(failed.saved[id].lapses,0);
});
test("06–07 hint/reveal, undo, neutral skip and passive familiarity",()=>{
  const s=finish(begin(base()),now,()=>false,true);assert.equal(s.events[0].vocab?.rating,3);assert.equal(s.saved[id].skills?.spelling?.hits,0);assert.equal(s.events[0].vocab?.hints,1);
  const test=begin(base(),"learn",now,"flashcard"), x=session(test);
  const revealed=studyAction(test,x.id,0,"reveal");assert(session(revealed).checked);
  const undone=studyAction(revealed,x.id,0,"undo");assert(!session(undone).checked);
  const end=finish(undone,now);assert.equal(end.events[0].vocab?.rating,1);assert.equal(end.events.length,1);
  const due=begin(successful,"review",now+600000);const y=session(due),skip=advanceStudy(due,y.id,0,true,now+600000);
  assert.equal(skip.saved[id].due,due.saved[id].due);assert.equal(skip.saved[id].lapses,0);assert.equal(skip.saved[id].skips,1);assert.equal(skip.events.at(-1)?.kind,"practice");assert.equal(skip.events.at(-1)?.correct,undefined);
});
test("08–10 exact due, lapse, 7/30/90-day absences and relearning priority",()=>{
  const a=successful.saved[id]; assert(!isDue(a,a.due-1));assert(isDue(a,a.due));
  const r=schedule(a,4,a.due),f=schedule(r,1,r.due);
  assert.equal(r.interval,1);assert.equal(f.phase,"RELEARNING");assert.equal(f.lapses,1);
  assert.equal(schedule(f,1,f.due).lapses,1);
  for(const n of [7,30,90]){ const s=base();s.saved[id]=r;assert.equal(queue(s,null,now+n*DAY).due[0].id,id);assert.equal(schedule(r,4,now+n*DAY).interval,6);}
  assert.throws(()=>schedule(a,4,Infinity));assert.throws(()=>schedule(a,4,now,-1));
});
test("11–12 midnight, timezone, backward clock and bounded future dates",()=>{
  const before=new Date(2026,9,22,23,59).getTime(),after=before+120000,s=finish(begin(base(),"learn",before),after);
  assert.equal(queue(s,null,before).newToday,0);assert.equal(queue(s,null,after).newToday,1);
  const old=process.env.TZ;
  try { for(const zone of ["Asia/Bangkok","America/Los_Angeles","Pacific/Auckland"]){process.env.TZ=zone;assert.equal(isDue(s.saved[id],s.saved[id].due),true);assert.equal(queue(s,null,after).newToday,1);} }finally{if(old===undefined)delete process.env.TZ;else process.env.TZ=old;}
  assert(schedule(s.saved[id],4,before).due>after);
});
test("13–17 double actions, kill during answer/feedback/commit, pause, resume, abandon and stale callbacks",()=>{
  let s=begin(base(),"learn",now,"flashcard"); const x=session(s);
  s=studyAction(s,x.id,0,"compare");s=reload(s);assert(session(s).tasks[0].compared);
  s=studyAction(s,x.id,0,"pause");assert.equal(checkStudy(s,x.id,0,w.meaning),s);
  s=studyAction(reload(s),x.id,0,"resume");s=checkStudy(s,x.id,0,w.meaning,5);const checked=reload(s);
  assert.equal(checkStudy(checked,x.id,0,"x"),checked);assert(session(checked).checked);assert.equal(checked.events.length,0);
  s=reload(advanceStudy(checked,x.id,0,false,now));assert.equal(s.events.length,1);assert.equal(advanceStudy(s,x.id,0,false,now),s);
  assert.equal(s.events[0].vocab?.rating,4); s=studyAction(s,x.id,1,"finish");assert(!s.vocabulary!.session);
  s=begin(s,"early",now+1);assert.equal(checkStudy(s,x.id,0,w.meaning),s);
  assert(!studyAction(s,session(s).id,0,"abandon").vocabulary!.session);
});
test("18–22 edit/delete in session, multiple membership, senses, imports and legacy dates",()=>{
  const s=base(), c={...s.collections[0],id:"personal",wordIds:[]};
  const other:Word={...w,id:"another-sense",meaning:"áo tu sĩ",pos:"noun"};
  let lib=mergeWords(s,[w,other,{...w,id:"alias-id"}],c,true);
  assert.deepEqual(lib.collections.at(-1)?.wordIds,[id,other.id]);assert.equal(Object.keys(lib.saved).length,2);
  assert.throws(()=>mergeWords(lib,[{...w,meaning:"conflicting"}],c,true));
  lib=begin(lib);const x=session(lib);const options=JSON.stringify(x.tasks);
  lib={...lib,wordEdits:{[id]:{meaning:"nghĩa mới",pos:w.pos,ipa:w.ipa,example:w.example}}};
  assert.equal(JSON.stringify(reload(lib).vocabulary!.session!.tasks),options);
  assert.equal(finish(lib,now).events.length,0);
  const saved=lib.saved[id];lib=removeMember(lib,c.id);assert(lib.collections[0].wordIds.includes(id));assert.equal(lib.saved[id].due,saved.due);assert(!lib.saved[id].collectionId || lib.collections.some(v=>v.id===lib.saved[id].collectionId));
  const old=JSON.parse(JSON.stringify(successful));delete old.vocabularyVersion;delete old.vocabulary;delete old.saved[id].phase;delete old.saved[id].algorithm;delete old.saved[id].skills;delete old.saved[id].lastReview;delete old.saved[id].startedAt;old.saved[id].interval=8;old.saved[id].repetitions=3;old.saved[id].note="keep";old.events=[];
  const m=validateState(old);assert.equal(m.saved[id].due,old.saved[id].due);assert.equal(m.saved[id].phase,"REVIEW");assert.equal(m.saved[id].note,"keep");assert.equal(m.saved[id].skills,undefined);assert.equal(m.saved[id].lastReview,undefined);assert.deepEqual(reload(m),m);
  assert.throws(()=>parseVocabulary(JSON.stringify([w,w])));assert.throws(()=>parseWordLines("a".repeat(101)));assert.throws(()=>parseWordLines(Array.from({length:101},(_,i)=>String(i)).join("\n")));assert.deepEqual(parseWordLines(" habit\nHabit\n love "),["Habit","love"]);
});
test("Legacy in-flight feedback keeps its selected option and restores exactly once",()=>{
  const s=base(), old=JSON.parse(JSON.stringify(s));delete old.vocabularyVersion;
  const settings=old.vocabulary.settings;for(const k of ["dailyNew","dailyReview","maxInterval","pauseBacklog"])delete settings[k];
  old.vocabulary.session={id:"legacy-run",collectionId:"daily",kind:"learn",started:now,wordIds:[id],tasks:[{wordId:id,mode:"meaning"}],index:0,answer:w.meaning,checked:true,correct:true,mistakes:[],skipped:[],committed:[],attempts:1,hits:1};
  const revived=validateState(old),x=session(revived);assert(x.checked);assert.equal(x.answer,w.meaning);assert(x.tasks[0].options?.includes(x.answer));
  const done=reload(advanceStudy(revived,x.id,0,false,now));assert.equal(done.events.length,1);assert.equal(done.events[0].vocab?.rating,3);assert.equal(advanceStudy(done,x.id,0,false,now),done);
  old.vocabulary.session.tasks[0].wordId="unknown";const raw=JSON.stringify(old);assert.throws(()=>validateState(old));assert.equal(JSON.stringify(old),raw);
});
test("23–24 seeded alternatives, insufficient distractors, inflection, spelling and validated equivalents",()=>{
  const s=base();const p=begin(s);assert.deepEqual(session(p),session(begin(s)));const positions=new Set<number>();
  for(let n=1;n<=40;n++){const q=question(s,w,"meaning",seeded(n)); positions.add(q.options!.indexOf(w.meaning));assert.equal(new Set(q.options!.map(t=>t.toLowerCase())).size,q.options!.length);}
  assert.equal(positions.size,4);
  const only=base(); const indexWords=words.map(v=>[v.id,{meaning:"un sens",pos:v.pos,ipa:v.ipa,example:v.example}]); only.wordEdits=Object.fromEntries(indexWords);
  assert.equal(question(only,{...w,meaning:"un sens"},"meaning",seeded(1)).mode,"flashcard");
  for(const [term,pos,example,solution] of [["go","verb","We went home.","went"],["child","noun","Two children played.","children"],["look after","verb","She looked after him.","looked after"],["a+b","noun","Try a+b here.","a+b"]]) {
    const v={...w,term,pos,example},gap=contextGap(v)!;assert.equal(gap.solution,solution);assert(evaluate({wordId:id,mode:"context",...gap},v,solution).correct);if(term!==solution)assert(!evaluate({wordId:id,mode:"context",...gap},v,term).correct);
  }
  assert.equal(contextPrompt({...w,term:"art",example:"Start here."}),"");
  const t:VocabTask={wordId:id,mode:"writing"};for(const [a,m] of [["hbit","Thiếu"],["habb it",""],["habiit","Thừa"],["havit","ký tự"],["hbiat",""]]){const r=evaluate(t,w,a);assert(!r.correct);if(m)assert(r.detail?.includes(m));}
  assert(evaluate(t,{...w,term:"colour"}," COLOR! ").correct);assert(evaluate({...t,mode:"meaning"},{...w,meanings:["nếp quen"]},"NẾP QUEN.").correct);
});
test("25–26 offline pure engine and 5,000 library cards",()=>{
  const s=base(),folder=s.collections[0];const entries=Array.from({length:5000},(_,i)=>({...w,id:"load-"+i,term:"example "+i,meaning:"mục "+i}));
  const lib=mergeWords(s,entries,folder,true);const checked=reload(lib);assert.equal(Object.keys(checked.saved).length,5000);
  const start=performance.now();const x=startStudy(checked,folder.id,"mixed",now,undefined,99);assert(x.tasks.length>0);assert(JSON.stringify(x).length<100000);
  console.log("5,000 cards: "+Math.round(performance.now()-start)+" ms session generation; "+JSON.stringify(lib).length+" stored characters");
});
test("27–30 early/free/mixed preserve due, analytics, corruption rejection, full backlog drains",()=>{
  for(const kind of ["early","practice","mixed"] as const){const r=finish(begin(successful,kind,now+1),now+1);assert.equal(r.saved[id].due,successful.saved[id].due);assert.equal(r.events.at(-1)?.kind,"practice");}
  const bad=JSON.parse(JSON.stringify(successful));bad.vocabulary.session.tasks[0].wordId="missing";assert.throws(()=>validateState(bad));
  const backup=JSON.stringify(successful);const invalid=JSON.parse(backup);invalid.vocabularyVersion=7;assert.throws(()=>validateState(invalid));assert.equal(JSON.stringify(successful),backup);
  const s=base();s.vocabulary!.settings.dailyReview=2;
  const lib=mergeWords(s,words.slice(0,8),s.collections[0],true);for(const c of Object.values(lib.saved)){c.phase="REVIEW";c.repetitions=1;c.interval=1;c.due=now-2*DAY;}
  assert.equal(queue(lib,null,now).due.length,8);assert.equal(eligibleWords(lib,null,"learn",now).length,0);
  let current=lib;const done=new Set<string>();
  for(let day=0;day<4;day++){const when=now+day*DAY;const due=eligibleWords(current,null,"review",when);assert.equal(due.length,2);for(const w of due)done.add(w.id);current={...current,vocabulary:{settings:s.vocabulary!.settings,session:startStudy(current,null,"review",when,due.map(w=>w.id),day,"flashcard")}};current=finish(current,when);assert.equal(eligibleWords(current,null,"review",when).length,0);}
  assert.equal(done.size,8);assert.equal(new Set(current.events.map(e=>e.id)).size,current.events.length);assert.equal(vocabularyStats(current,now+3*DAY).reviewToday,2);
});
test("Learner simulations, evidence decay, leeches, suspension and calendar limits",()=>{
  for (const profile of ["strong","forgetful","absent","hints"]) {
    let s=finish(begin(base()),now);for(let i=0;i<15;i++){
      const at=s.saved[id].due+(profile==="absent"?7*DAY:0);
      s=finish(begin(s,"review",at),at,t=>profile==="forgetful"&&i%2===1&&!t.retry,profile==="hints");
      const c=s.saved[id];assert(Number.isFinite(c.due)&&c.due>at&&c.interval>0&&c.interval<=365);for(const e of Object.values(c.skills??{}))assert(skillLevel(e,at)>=0&&skillLevel(e,at)<=3);
    }
    if(profile==="strong"){assert(["good","mastered"].includes(mastery(s.saved[id],s.saved[id].lastReview)));assert(!["good","mastered"].includes(mastery(s.saved[id],s.saved[id].lastReview!+90*DAY)));}
    if(profile==="forgetful"){assert(difficult(s.saved[id]));assert(weakWords(s,[w],"lapses").length);const paused=toggleSuspend(s,id);assert(!isDue(paused.saved[id],paused.saved[id].due));}
  }
});
console.log(checks+" vocabulary scenario groups passed");
