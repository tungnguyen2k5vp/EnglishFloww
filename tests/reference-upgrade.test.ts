import assert from "node:assert/strict";
import { initialState, newSaved } from "../src/domain.ts";
import { words } from "../src/data.ts";
import { collectionPayload, readSharedCollection, shareCode } from "../src/collection-share.ts";
import { serializeLearningBackup, parseLearningBackup, restoreLearningBackup } from "../src/learning-backup.ts";
import { reminderNotification } from "../src/reminders.ts";
import { beginExam, exportIeltsStorage, importIeltsStorage } from "../src/ielts-exam.ts";
import exams from "../public/content/ielts-tests.json" with { type: "json" };
import type { Exam } from "../src/ielts-exam.ts";

const values=new Map<string,string>();
Object.defineProperty(globalThis,"localStorage",{value:{get length(){return values.size;},key:(i:number)=>[...values.keys()][i],getItem:(key:string)=>values.get(key)??null,setItem:(key:string,text:string)=>values.set(key,text),removeItem:(key:string)=>values.delete(key)}});
Object.defineProperty(globalThis,"window",{value:new EventTarget()});

const state=initialState(), habit=words.find(w=>w.id==="habit")!;
const payload=collectionPayload("Tiếng Anh hằng ngày",[habit]);
assert.deepEqual(readSharedCollection(shareCode(payload)),readSharedCollection(payload));
assert.throws(()=>readSharedCollection("EF1.invalid!"));
assert.throws(()=>readSharedCollection("unknown-id"));

const now=new Date(2026,11,7,19,20).valueOf();
state.profile.reminder={enabled:true,time:"19:00",end:"21:00"};
state.saved.habit={...newSaved("habit",state.collections[0].id,now),phase:"REVIEW",due:now-1000};
const notified=reminderNotification(state,now);
assert.equal(notified.notifications?.[0].link,"review");
assert.strictEqual(reminderNotification(notified,now+60000),notified);
assert.strictEqual(reminderNotification(state,now+3*3600000),state);

const draftKey="englishflow.collection-draft.new";
localStorage.setItem(draftKey,JSON.stringify({name:"Nháp",text:"habit",reviewedText:"",rows:null}));
const attempt=beginExam(exams.tests[0] as Exam,now);
importIeltsStorage({version:1,attempts:[attempt]});
const backup=parseLearningBackup(serializeLearningBackup(notified));
assert.deepEqual(parseLearningBackup(JSON.stringify(state)).state,state);
assert.deepEqual(backup.state.saved,state.saved);
localStorage.removeItem(draftKey);
importIeltsStorage({version:1,attempts:[]});
assert.equal(restoreLearningBackup(backup,()=>false),false);
assert.deepEqual(exportIeltsStorage().attempts,[]);
assert.equal(localStorage.getItem(draftKey),null);
assert.equal(restoreLearningBackup(backup,()=>true),true);
assert.equal(exportIeltsStorage().attempts[0].deadline,attempt.deadline);
assert.equal(JSON.parse(localStorage.getItem(draftKey)!).text,"habit");
assert.throws(()=>parseLearningBackup(JSON.stringify({...state,englishFlowExtensions:{version:1,video:{}}})));
console.log("PASS: UTF-8 vocabulary sharing, reminder window and dedupe, legacy backup, draft and IELTS restore, failed write rollback.");
