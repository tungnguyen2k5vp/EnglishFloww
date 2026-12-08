import assert from "node:assert/strict";
import { exerciseAnswer, exerciseBlanks, parseExerciseAttempt, validExerciseDrafts } from "../src/exercise-practice.ts";

const text = "Every morning, I take a break before I check my phone. I open a book.";
const easy = exerciseBlanks(text, "gap", "easy");
const hard = exerciseBlanks(text, "gap", "hard");
assert.ok(easy.length && hard.length > easy.length);
assert.equal(exerciseBlanks(text, "phrase", "easy")[0].answer, "I take");
assert.equal(exerciseBlanks(text, "phrase", "hard")[0].answer, "I take a");
assert.equal(exerciseBlanks("Hello!", "phrase", "hard")[0].answer, "Hello");
assert.deepEqual(exerciseBlanks("…", "gap", "easy"), []);
assert.equal(exerciseAnswer("I’m  ready. Are you?"), exerciseAnswer("i'm ready, are you"));
assert.notEqual(exerciseAnswer("we can go"), exerciseAnswer("we can't go"));

const attempt = { id: "c5553384-c06b-4ede-9a42-ca07b38bf7aa", answers: { 0: "hello" }, index: 0, revealed: false };
const draft = JSON.stringify(attempt);
assert.deepEqual(parseExerciseAttempt(draft), attempt);
assert.ok(validExerciseDrafts({ "morning-audio:easy": "gap", "morning-audio:easy.gap": draft }));
assert.ok(!validExerciseDrafts({ "morning-audio:medium.gap": draft }));
assert.ok(!validExerciseDrafts({ "morning-audio:hard.gap": JSON.stringify({ ...attempt, answers: { constructor: "invalid" } }) }));
assert.ok(!validExerciseDrafts({ "morning-audio:hard.dictation": "dictation" }));