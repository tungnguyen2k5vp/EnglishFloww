import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import baseline from '../content/source/grammar-baseline.json' with { type:'json' };
import { buildGrammar } from './grammar-content.mjs';

export function validateGrammar(lessons) {
  assert.equal(baseline.length,60);
  assert.equal(lessons.length,80);
  const ids=new Set(lessons.map(l=>l.id)),questionIds=new Set();
  assert.equal(ids.size,80);
  for(const old of baseline) assert(ids.has(old.id),'Lost existing lesson '+old.id);
  for(const lesson of lessons) {
    assert(lesson.questions.length>=10,lesson.id+' needs ten questions');
    assert.equal(new Set(lesson.questions.map(q=>q.prompt)).size,lesson.questions.length,'Duplicate prompt in '+lesson.id);
    const positions=lesson.questions.map(q=>q.options.indexOf(q.answer));
    assert(new Set(positions).size>1,'Correct positions must vary: '+lesson.id);
    assert(!positions.every((position,index)=>position===positions[index%2]),'Predictable alternating answers: '+lesson.id);
    assert(lesson.explanation && lesson.formula && lesson.comparison);
    assert(lesson.examples.length>=2 && lesson.examples.every(e=>e.includes('→')),'Bilingual examples: '+lesson.id);
    assert(lesson.commonErrors?.length,'Missing learner error: '+lesson.id);
    for(const p of lesson.prerequisites) assert(ids.has(p) && p!==lesson.id,'Invalid prerequisite '+lesson.id);
    for(const q of lesson.questions) {
      assert(!questionIds.has(q.id),'Duplicate question ID '+q.id); questionIds.add(q.id);
      assert.equal(q.lessonId,lesson.id);
      assert(q.explanation && q.acceptedAnswers.includes(q.answer));
      assert(q.options.length>=2 && new Set(q.options).size===q.options.length);
      assert.equal(q.options.filter(o=>o===q.answer).length,1);
    }
  }
  const visiting=new Set(),done=new Set(),byId=new Map(lessons.map(l=>[l.id,l]));
  function visit(id) { assert(!visiting.has(id),'Prerequisite cycle at '+id);if(done.has(id))return;visiting.add(id);for(const p of byId.get(id).prerequisites)visit(p);visiting.delete(id);done.add(id); }
  for(const id of ids)visit(id);
  return {lessons:lessons.length,questions:questionIds.size};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const lessons=buildGrammar();
  assert.deepEqual(lessons,buildGrammar(),'Grammar generation must be deterministic');
  console.log(validateGrammar(lessons));
}
