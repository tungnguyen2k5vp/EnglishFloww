import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {answerExam,beginExam,correctExamAnswer,latestMockSubmission,remainingSeconds,submitExam,validateIeltsStorage,type Exam} from "../src/ielts-exam.ts";
const catalog=JSON.parse(readFileSync("public/content/ielts-tests.json","utf8"));
const tests=catalog.tests as Exam[];
assert.equal(tests.filter(t=>t.skill==="Reading"&&t.mode==="mini").length,10);
assert.equal(tests.filter(t=>t.skill==="Listening"&&t.mode==="mini").length,10);
assert.equal(tests.filter(t=>t.mode==="full-draft").length,0);
assert.equal(tests.filter(t=>t.mode==="full").length,4);
for(const exam of tests.filter(t=>t.mode==="full")){
  assert.equal(exam.sections.flatMap(s=>s.questions).length,40);
  if(exam.skill==="Reading"){
    assert.equal(exam.sections.length,3);
    const words=exam.sections.reduce((n,s)=>n+s.passage.split(/\s+/).length,0);
    assert.ok(words>=2150&&words<=2750);assert.equal(exam.seconds,3600);
  }else{
    assert.equal(exam.skill,"Listening");assert.equal(exam.seconds,1800);assert.equal(exam.sections.length,4);
    assert.ok(exam.sections.every(s=>s.questions.length===10&&s.audioKind==="synthetic"&&s.audioSeconds&&s.audioSeconds>=210));
  }
}
assert.equal(new Set(tests.map(t=>t.id)).size,tests.length);
for(const t of tests){const ids=new Set<string>();for(const s of t.sections){assert.ok(s.passage);if(s.audio)assert.ok(existsSync("public"+s.audio));for(const q of s.questions){assert.ok(!ids.has(q.id));ids.add(q.id);assert.ok(q.explanation);if(q.type!=="writing"&&q.type!=="speaking"){assert.ok(q.acceptedAnswers.length);assert.equal(correctExamAnswer(q,q.acceptedAnswers[0]),true);if(q.options)assert.ok(q.options.includes(q.acceptedAnswers[0]));}}}if(t.mode==="full-draft")assert.match(t.note,/NOT a full test/);}
const exam=tests[0],question=exam.sections[0].questions[0],start=1000000;
let attempt=beginExam(exam,start);
assert.equal(remainingSeconds(attempt,start+61500),539,"wall clock accounts for background time");
attempt=answerExam(attempt,question.id,"False",start+1000);
const restored=validateIeltsStorage(JSON.parse(JSON.stringify({version:1,attempts:[attempt]}))).attempts[0];
assert.equal(restored.answers[question.id],"False");
assert.equal(remainingSeconds(restored,start+600001),0,"reload cannot extend deadline");
assert.deepEqual(answerExam(restored,question.id,"True",restored.deadline),restored,"expired answers are immutable");
const submitted=submitExam(restored,restored.deadline+50000);
assert.equal(submitted.submittedAt,restored.deadline);assert.equal(submitted.timedOut,true);
assert.deepEqual(submitExam(submitted,start+1000),submitted,"submit is idempotent");
assert.deepEqual(answerExam(submitted,question.id,"True",start+1000),submitted);
assert.throws(()=>validateIeltsStorage({version:1,attempts:[{...attempt,deadline:0}]}));
assert.throws(()=>validateIeltsStorage({version:1,attempts:[attempt,attempt]}));
const completion={id:"x",type:"completion" as const,prompt:"",explanation:"",acceptedAnswers:["growing medium","substrate"],wordLimit:2};
assert.equal(correctExamAnswer(completion,"  GROWING   medium  "),true);
assert.equal(correctExamAnswer(completion,"a growing medium"),false);
assert.equal(correctExamAnswer(completion,"substrate"),true);
assert.equal(correctExamAnswer({...completion,type:"writing"},"any essay"),null);
const mockTests=(catalog.mock.testIds as string[]).map(id=>tests.find(test=>test.id===id)!);
assert.deepEqual(mockTests.map(test=>test.skill),["Listening","Reading","Writing","Speaking"]);
assert.equal(mockTests.reduce((n,test)=>n+test.seconds,0),164*60);
const oldAttempt=submitExam(beginExam(mockTests[0],start-10000),start-5000);
const earlyAttempt=submitExam(beginExam(mockTests[0],start+1000),start+2000);
const latest=submitExam(beginExam(mockTests[0],start+3000),start+4000);
const pending=beginExam(mockTests[0],start+5000);
const mock={startedAt:start,testIds:mockTests.map(test=>test.id),manualScores:{[latest.id]:8}};
const storage=validateIeltsStorage(JSON.parse(JSON.stringify({version:1,attempts:[oldAttempt,earlyAttempt,latest,pending],mock})));
assert.equal(latestMockSubmission(storage,mockTests[0].id)?.id,latest.id);
assert.equal(latestMockSubmission({...storage,attempts:[oldAttempt,pending]},mockTests[0].id),undefined);
assert.throws(()=>validateIeltsStorage({...storage,mock:{...mock,testIds:[mockTests[0].id]}}));
assert.throws(()=>validateIeltsStorage({...storage,mock:{...mock,manualScores:{[latest.id]:11}}}));
console.log("IELTS engine: timing, reload, submission, grading, word limits, catalog and local media checks passed.");
