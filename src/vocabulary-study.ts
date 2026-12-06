import type { AppState, Focus, Mistake, Rating, Skill, StudyKind, VocabMode, VocabSession, VocabTask, Word } from "./model.ts";
import { DAY, mastery, newSaved, schedule } from "./vocabulary-scheduler.ts";
import { defaultVocabSettings, eligibleWords, queue, senseKey, wordIndex } from "./vocabulary-library.ts";
import { answerKey, contextGap, evaluate, modeSkills, question, retryMode, seeded, shuffle } from "./vocabulary-questions.ts";
export { collectionWords, defaultVocabSettings, eligibleWords, vocabWords } from "./vocabulary-library.ts";
export { contextPrompt, expectedAnswer } from "./vocabulary-questions.ts";

function modesFor(s: AppState, w: Word, kind: StudyKind, n: number, focus?: Focus): VocabMode[] {
  if (focus === "flashcard") return ["flashcard"];
  if (focus === "spelling") return ["writing"];
  if (focus === "listening") return ["dictation", "listening"];
  if (focus === "confusion") return ["word", "writing"];
  const settings = s.vocabulary?.settings ?? defaultVocabSettings(), card = s.saved[w.id];
  const config = kind === "learn" ? settings.fresh : settings.review;
  const enabled = (["meaning", "word", "listening", "writing"] as const).filter(m => config[m] > 0);
  const weak = (m: VocabMode) => Math.max(0, ...modeSkills[m].map(skill => card?.skills?.[skill]?.misses ?? 0));
  const recognition = enabled.filter(m => m !== "writing");
  const ranked = recognition.length ? [...recognition.slice(n % recognition.length), ...recognition.slice(0, n % recognition.length)].sort((a,b) => weak(b) - weak(a)) : [];
  const active: VocabMode[] = [];
  if (config.writing) active.push("writing");
  if (settings.context && contextGap(w)) active.push("context");
  if (config.listening && (kind !== "learn" || weak("dictation"))) active.push("dictation");
  if (kind === "mixed" || kind !== "learn" && card?.phase === "REVIEW") active.push("flashcard");
  const tested = (m: VocabMode) => card?.skills?.[modeSkills[m][0]]?.attempts ?? 0;
  const ordered = active.length ? [...active.slice(n % active.length), ...active.slice(0, n % active.length)].sort((a,b) => weak(b) - weak(a) || tested(a) - tested(b)) : [];
  const list: VocabMode[] = [];
  if (ranked[0] && (kind === "learn" || !ordered.length || weak(ranked[0]) || kind === "mixed")) list.push(ranked[0]);
  if (ordered[0]) list.push(ordered[0]);
  if (kind === "mixed" && ordered[1]) list.push(ordered[1]);
  return list;
}

export function startStudy(s: AppState, id: string | null, kind: StudyKind, now = Date.now(), selected?: string[], seed = crypto.getRandomValues(new Uint32Array(1))[0], focus?: Focus, known: string[] = []): VocabSession {
  const settings = s.vocabulary?.settings ?? defaultVocabSettings(), random = seeded(seed);
  let pool = eligibleWords(s, id, kind, now, focus);
  if (selected) { const index = new Map(pool.map(w => [w.id, w])); pool = [...new Set(selected)].map(k => index.get(k)).filter((w): w is Word => !!w); }
  else if (kind === "learn" && settings.random || kind === "mixed") pool = shuffle(pool, random);
  const limit = kind === "learn" ? Math.min(settings.fresh.limit,queue(s,id,now).newBudget) : settings.review.limit;
  pool = pool.slice(0,limit).map(w=>{
    const context=s.saved[w.id]?.contexts?.at(-1);
    if(!context || context.en.length>1000)return w;
    const contextual={...w,example:context.en,...(context.vi?{exampleVi:context.vi}:{})};
    return contextGap(contextual)?contextual:w;
  });
  const wordIds = pool.map(w => w.id), stages = pool.map((w, i) => {
    const modes: VocabTask["mode"][] = [];
    if (kind === "learn" && focus !== "flashcard" && !known.includes(w.id)) {
      if (!selected) modes.push("intro");
      if (settings.firstWriting) modes.push("copy");
    }
    modes.push(...(known.includes(w.id) ? ["writing" as const] : modesFor(s, w, kind, i, focus)));
    const pairs = focus === "confusion" ? s.events.flatMap(e => e.target === w.id ? e.vocab?.confused ?? [] : e.vocab?.confused.includes(w.id) ? [e.target] : []) : [];
    const confused = [...new Set(pairs)].map(k => wordIndex(s).get(k)).filter((v): v is Word => !!v);
    return modes.map(mode => ({ ...question(s, w, mode, random, pool, confused), ...(known.includes(w.id) ? {primed:true} : {}) }));
  });
  const tasks: VocabTask[] = [];
  for (let step = 0; stages.some(list => step < list.length); step++) for (const list of stages) if (list[step]) tasks.push(list[step]);
  for (let i = 1; i < tasks.length; i++) {
    if (tasks[i-1].wordId === tasks[i].wordId && ["writing","flashcard","dictation","context"].includes(tasks[i].mode)) tasks[i].primed = true;
  }
  return { id: now.toString(36) + "-" + seed.toString(36) + "-" + s.events.length.toString(36), collectionId: id ?? "", kind, seed, focus, started: now, wordIds,
    snapshots: Object.fromEntries(pool.map(w => [w.id, { ...w }])), originalDue: Object.fromEntries(pool.map(w => [w.id, s.saved[w.id]?.due ?? null])),
    tasks, index: 0, answer: "", checked: false, correct: false, mistakes: [], skipped: [], committed: [], attempts: 0, hits: 0 };
}
function current(s: AppState, id: string, i: number) {
  const x = s.vocabulary?.session;
  return x?.id === id && x.index === i && !x.paused && x.tasks[i] ? x : undefined;
}
function put(s: AppState, session: VocabSession): AppState { return { ...s, vocabulary: { ...s.vocabulary!, session } }; }
function replaceTask(x: VocabSession, task: VocabTask) { const tasks = [...x.tasks]; tasks[x.index] = task; return tasks; }

export function checkStudy(s: AppState, id: string, i: number, answer: string, rating?: Rating, elapsedMs?: number): AppState {
  const x = current(s, id, i);
  if (!x || x.checked || !answer.trim() || answer.length > 1000) return s;
  const task = x.tasks[i], w = x.snapshots[task.wordId];
  if (rating && (task.mode !== "flashcard" || !task.compared)) return s;
  const result = rating ? { correct: rating !== 1, rating, ...(rating === 1 ? { error: "meaning" as const } : {}) } : evaluate(task, w, answer);
  const observation = task.result ?? { ...result, ms: Number.isFinite(elapsedMs) ? Math.min(300000, Math.max(0, Math.round(elapsedMs!))) : undefined };
  const counted = !!modeSkills[task.mode].length && !task.retry && !task.result;
  return put(s, { ...x, tasks: replaceTask(x, { ...task, result: observation }), answer, checked: true, correct: result.correct,
    attempts: x.attempts + Number(counted), hits: x.hits + Number(counted && result.correct && !task.hinted && !task.revealed),
    mistakes: counted && (!result.correct || task.hinted || task.revealed) ? [...new Set([...x.mistakes, w.id])] : x.mistakes });
}
export function studyAction(s: AppState, id: string, i: number, action: "hint" | "reveal" | "undo" | "compare" | "pause" | "resume" | "abandon" | "finish"): AppState {
  const x = s.vocabulary?.session;
  if (!x || x.id !== id || x.index !== i) return s;
  if (action === "finish" || action === "abandon") {
    if (action === "finish" && i < x.tasks.length) return s;
    return { ...s, vocabulary: { settings: s.vocabulary!.settings } };
  }
  if (action === "pause" || action === "resume") return put(s, { ...x, paused: action === "pause" });
  const t = x.tasks[i]; if (x.paused || !t) return s;
  if (action === "undo") return x.checked ? put(s, { ...x, checked: false, correct: false,
    hits: x.hits - Number(!!modeSkills[t.mode].length && !t.retry && !t.hinted && !t.revealed && !!t.result?.correct), tasks: replaceTask(x, { ...t, revealed: true }) }) : s;
  if (x.checked) return s;
  if (action === "compare") return t.mode === "flashcard" ? put(s, { ...x, tasks: replaceTask(x, { ...t, compared: true }) }) : s;
  if (action === "hint") return t.hinted ? s : put(s, { ...x, tasks: replaceTask(x, { ...t, hinted: true }) });
  const revealed = put(s, { ...x, tasks: replaceTask(x, { ...t, revealed: true }) });
  return checkStudy(revealed, id, i, "…");
}

function commitWord(s: AppState, x: VocabSession, wordId: string, skip: boolean, now: number): AppState {
  const w = x.snapshots[wordId], live = wordIndex(s).get(wordId);
  const member = x.collectionId ? s.collections.find(c => c.id === x.collectionId)?.wordIds.includes(wordId) : s.saved[wordId] || s.collections.some(c => c.wordIds.includes(wordId));
  if (!live || !member || senseKey(live) !== senseKey(w) || s.saved[wordId]?.suspended) return s;
  const card = s.saved[wordId] ?? newSaved(wordId, x.collectionId || s.collections.find(c => c.wordIds.includes(wordId))?.id || "", now);
  const at = Math.max(now, card.lastReview ?? 0);
  const rows = x.tasks.filter(t => t.wordId === wordId && t.result && modeSkills[t.mode].length);
  const first = rows.filter(t => !t.retry), retries = rows.filter(t => t.retry);
  const independent = (t: VocabTask) => !!t.result?.correct && !t.hinted && !t.revealed;
  const errors = new Set<Mistake>(), confused = new Set<string>();
  const skills = { ...card.skills }, observed = new Map<Skill, boolean>();
  for (const t of rows) {
    if (t.result?.error) errors.add(t.result.error);
    if (t.result?.detail && (t.mode === "writing" || t.mode === "dictation") && !t.result.correct) errors.add("spelling");
    if (t.hinted || t.revealed) errors.add("hint");
    if (t.result?.confused) { confused.add(t.result.confused); errors.add("confusion"); }
    if (!t.retry && !(t.primed && independent(t))) for (const skill of modeSkills[t.mode]) observed.set(skill, (observed.get(skill) ?? true) && independent(t));
  }
  for (const [skill, hit] of observed) {
    const e = skills[skill] ?? { attempts: 0, hits: 0, spaced: 0, last: at, misses: 0 };
    const time = Math.max(at, e.last);
    skills[skill] = { attempts: e.attempts + 1, hits: e.hits + Number(hit), misses: hit ? 0 : e.misses + 1, last: time,
      lastHit: hit ? time : e.lastHit, spaced: hit ? e.spaced + Number(e.lastHit !== undefined && time - e.lastHit >= DAY && !e.misses) : 0 };
  }
  const active = first.filter(t => !t.primed && ["writing", "context", "dictation", "flashcard"].includes(t.mode));
  let rating: Rating = 4;
  if (first.some(t => !t.result!.correct || t.revealed) || x.mistakes.includes(wordId) && !rows.some(t => t.hinted)) rating = 1;
  else if (!active.length || first.some(t => t.hinted || t.result!.rating === 3)) rating = 3;
  else if (["good", "mastered"].includes(mastery(card, at)) && active.some(t => t.result!.rating === 5 || t.mode !== "flashcard" && (t.result!.ms ?? Infinity) <= 8000)) rating = 5;
  const prior = card.phase, scheduled = !skip && first.length > 0 && (x.kind === "learn" && card.phase === "NEW" || x.kind === "review" && card.phase !== "NEW" && card.due <= at && x.originalDue[wordId] === card.due);
  const next = scheduled ? schedule(card, rating, at, s.vocabulary!.settings.maxInterval) : card;
  const saved = { ...s.saved, [wordId]: { ...next, ...(observed.size ? { skills } : {}), ...(skip ? { skips: (card.skips ?? 0) + 1 } : {}) } };
  const eventId = x.id + ":w" + x.wordIds.indexOf(wordId);
  if (s.events.some(e => e.id === eventId)) return s;
  return { ...s, saved, events: [...s.events, { id: eventId, target: wordId, at, kind: scheduled ? "review" : "practice", correct: first.length ? rating >= 3 && first.every(independent) : undefined,
    vocab: { purpose: x.kind, prior, rating: skip || !first.length ? undefined : rating, first: first.length, hits: first.filter(independent).length,
      retries: retries.length, recovered: retries.filter(t => t.result?.correct).length, hints: rows.filter(t => t.hinted || t.revealed).length, errors: [...errors], confused: [...confused] } }] };
}
export function advanceStudy(s: AppState, id: string, i: number, skip = false, now = Date.now()): AppState {
  const x = current(s, id, i);
  if (!x || (!skip && !x.checked)) return s;
  const t = x.tasks[i], w = x.snapshots[t.wordId];
  let tasks = [...x.tasks];
  if (skip) tasks = tasks.filter((other, j) => j <= i || other.wordId !== w.id);
  else if ((!x.correct || t.hinted || t.revealed) && t.mode !== "intro" && tasks.filter(other => other.wordId === w.id && other.retry).length < 2) {
    const other = question(s, w, retryMode(t.mode, w), seeded(x.seed ^ (i + 1)), Object.values(x.snapshots));
    tasks.push({ ...other, retry: true });
  }
  const done = !x.committed.includes(w.id) && !tasks.slice(i + 1).some(other => other.wordId === w.id);
  const session = { ...x, tasks, index: i + 1, checked: false, correct: false, answer: "",
    skipped: skip ? [...new Set([...x.skipped, w.id])] : x.skipped, committed: done && !skip ? [...x.committed, w.id] : x.committed };
  if (!done) return put(s,session);
  const next = commitWord(s, session, w.id, skip, now);
  if (next === s && !skip) return put(s,{ ...session, committed:x.committed, skipped:[...new Set([...x.skipped,w.id])] });
  return put(next,session);
}
export const studyChoices = (_s: AppState, t: VocabTask, _i: number) => t.options ?? [];
export function parseWordLines(text: string) {
  const lines = text.split(/\r?\n/).map(t => t.trim()).filter(Boolean);
  if (lines.length > 100) throw Error("Mỗi bộ từ chỉ được thêm tối đa 100 từ một lần.");
  if (lines.some(t => t.length > 100 || /[\u0000-\u001f]/.test(t))) throw Error("Mỗi dòng cần một từ hoặc cụm từ, tối đa 100 ký tự.");
  return [...new Map(lines.map(t => [answerKey(t), t])).values()];
}
