import type { AppState, SavedWord, StudyEvent, VocabSession, VocabTask, Word } from "./model.ts";
import { defaultVocabSettings, wordIndex } from "./vocabulary-library.ts";
import { answerKey, choiceMode, evaluate, expectedAnswer } from "./vocabulary-questions.ts";
import { skillLabels, validTime } from "./vocabulary-scheduler.ts";

const integer = (n: unknown, max = Number.MAX_SAFE_INTEGER) => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= max;
const text = (s: unknown, max: number) => typeof s === "string" && s.length <= max;
const kinds = ["learn", "review", "early", "practice", "mixed"];
const phases = ["NEW", "LEARNING", "REVIEW", "RELEARNING"];
const errors = ["meaning", "recall", "spelling", "listening", "confusion", "form", "context", "hint"];
const modes = ["intro", "copy", "meaning", "word", "listening", "writing", "context"];
const optionalBool = (v: unknown) => v === undefined || typeof v === "boolean";
const rating = (q: unknown) => q === undefined || [1,3,4,5].includes(Number(q)) && typeof q === "number";
export function validCard(c: SavedWord) {
  return c.algorithm === 2 && phases.includes(c.phase) && optionalBool(c.suspended) && (c.skips === undefined || integer(c.skips)) &&
    [c.added, c.due].every(validTime) && [c.startedAt, c.lastReview].every(v => v === undefined || validTime(v)) &&
    (c.skills === undefined || !!c.skills && typeof c.skills === "object" && !Array.isArray(c.skills) && Object.entries(c.skills).every(([k,e]) =>
      Object.hasOwn(skillLabels, k) && !!e && [e.attempts,e.hits,e.spaced,e.misses].every(n => integer(n)) && e.hits <= e.attempts && e.spaced <= e.hits && e.misses <= e.attempts && validTime(e.last) && (e.lastHit === undefined || validTime(e.lastHit) && e.lastHit <= e.last)));
}
export function validLog(e: StudyEvent) {
  const v = e.vocab;
  return v === undefined || !!v && ["review","practice"].includes(e.kind) && kinds.includes(v.purpose) && phases.includes(v.prior) && rating(v.rating) &&
    [v.first,v.hits,v.retries,v.recovered,v.hints].every(n => integer(n, 20000)) && v.hits <= v.first && v.recovered <= v.retries &&
    Array.isArray(v.errors) && v.errors.length <= errors.length && v.errors.every(k => errors.includes(k)) && Array.isArray(v.confused) && v.confused.length <= 100 && v.confused.every(k => text(k,100));
}
export function validVocabulary(value: unknown, ids: Set<string>, collections: Set<string>, legacy: boolean, validWord: (w: unknown) => boolean) {
  if (!value || typeof value !== "object") return false;
  const {settings,session:x} = value as NonNullable<AppState["vocabulary"]>;
  if (!settings || ![settings.fresh,settings.review].every(c => c && integer(c.limit,20) && c.limit >= 1 && [c.meaning,c.word,c.listening,c.writing].every(n => integer(n,5)) && c.meaning+c.word+c.listening+c.writing > 0)
    || ![settings.firstWriting,settings.random,settings.autoAudio,settings.context].every(v => typeof v === "boolean")) return false;
  if (!legacy && (!integer(settings.dailyNew,200) || !integer(settings.dailyReview,1000) || !integer(settings.maxInterval,3650) || settings.maxInterval < 1 || typeof settings.pauseBacklog !== "boolean")) return false;
  if (x === undefined) return true;
  const list = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 20 && v.every(id => ids.has(id)) && new Set(v).size === v.length;
  if (!x || !text(x.id,100) || !x.id || typeof x.collectionId !== "string" || x.collectionId && !collections.has(x.collectionId) || !(legacy ? kinds.slice(0,2) : kinds).includes(x.kind) || !validTime(x.started) ||
    !list(x.wordIds) || ![x.mistakes,x.skipped,x.committed].every(v => list(v) && v.every(k => x.wordIds.includes(k))) ||
    !Array.isArray(x.tasks) || x.tasks.length > 20000 || !integer(x.index,x.tasks.length) || !text(x.answer,1000) || typeof x.checked !== "boolean" || typeof x.correct !== "boolean" || !integer(x.attempts) || !integer(x.hits,x.attempts)) return false;
  if (!legacy && (!integer(x.seed,0xffffffff) || !optionalBool(x.paused) || x.focus !== undefined && !["mistakes","spelling","listening","lapses","confusion","flashcard"].includes(x.focus) ||
    !x.snapshots || !x.originalDue || Object.keys(x.snapshots).length !== x.wordIds.length || !x.wordIds.every(id => Object.hasOwn(x.snapshots,id) && validWord(x.snapshots[id]) && x.snapshots[id].id === id && (x.originalDue[id] === null || validTime(x.originalDue[id]))) ||
    x.checked && !x.tasks[x.index]?.result)) return false;
  return x.tasks.every(t => {
    if (!t || !x.wordIds.includes(t.wordId) || !(legacy ? modes : [...modes,"flashcard","dictation"]).includes(t.mode) || !optionalBool(t.retry)) return false;
    if (legacy) return true;
    const r = t.result;
    if (![t.hinted,t.revealed,t.compared,t.primed].every(optionalBool) || t.gap !== undefined && !text(t.gap,2000) || t.solution !== undefined && !text(t.solution,1000) ||
      r !== undefined && (!r || typeof r.correct !== "boolean" || !rating(r.rating) || r.error !== undefined && !errors.includes(r.error) || r.detail !== undefined && !text(r.detail,2000) || r.ms !== undefined && !integer(r.ms,300000) || r.confused !== undefined && !ids.has(r.confused))) return false;
    return !choiceMode(t.mode) || Array.isArray(t.options) && t.options.length >= 1 && t.options.length <= 4 && t.options.every(v => text(v,1000)) &&
      t.options.includes(expectedAnswer(t,x.snapshots[t.wordId])) && Array.isArray(t.optionIds) && t.optionIds.length === t.options.length && t.optionIds.every(k => ids.has(k));
  });
}
// Input has passed the v1 structural checks. Recheck the resulting v2 graph before publishing.
export function migrateVocabulary(s: AppState): AppState {
  const index = wordIndex(s), saved: Record<string,SavedWord> = {};
  const members = new Map(s.collections.map(c => [c.id,new Set(c.wordIds)]));
  const dates = new Map<string, {first:number; last:number}>();
  for (const e of s.events) if (e.kind === "review") {
    const prior = dates.get(e.target);
    dates.set(e.target,{ first: Math.min(prior?.first ?? e.at,e.at), last: Math.max(prior?.last ?? e.at,e.at) });
  }
  for (const [id,c] of Object.entries(s.saved)) {
    members.get(c.collectionId)?.add(id);
    const history = dates.get(id);
    saved[id] = { ...c, algorithm: 2, phase: c.repetitions > 0 ? c.interval >= 1 ? "REVIEW" : "LEARNING" : c.lapses || history ? "RELEARNING" : "NEW",
      ...(history ? { startedAt: history.first, lastReview: history.last } : {}) };
  }
  const state: AppState = { ...s, vocabularyVersion: 2, saved, collections: s.collections.map(c => ({...c,wordIds:[...members.get(c.id)!]})) };
  if (!s.vocabulary) return state;
  const settings = {...defaultVocabSettings(), ...s.vocabulary.settings}, x = s.vocabulary.session;
  if (!x) return {...state,vocabulary:{settings}};
  const snapshots = Object.fromEntries(x.wordIds.map(id => [id,index.get(id)!]));
  // Reconstruct 1.7's exact option order so even a checked, interrupted question resumes.
  const all = [...Object.values(snapshots), ...[...index.values()].filter(w => !Object.hasOwn(snapshots,w.id))];
  const tasks = x.tasks.map((old,i) => {
    const t: VocabTask = {...old}, w = snapshots[t.wordId];
    if (choiceMode(t.mode)) {
      const byLabel = new Map<string,Word>();
      byLabel.set(expectedAnswer(t,w), w);
      for (const v of all) { const label = expectedAnswer(t,v); if (label.trim() && !byLabel.has(label) && answerKey(label) !== answerKey(expectedAnswer(t,w))) byLabel.set(label,v); if(byLabel.size === 4) break; }
      const options = [...byLabel.keys()]; t.options = options.map((_,j) => options[(j+i+1)%options.length]); t.optionIds = t.options.map(o => byLabel.get(o)!.id);
    }
    if (t.mode === "context") { t.solution = w.term; t.gap = w.example.replace(new RegExp(w.term.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"ig"),"______"); }
    if (i === x.index && x.checked) t.result = {...evaluate(t,w,x.answer), correct:x.correct};
    return t;
  });
  const session: VocabSession = {...x, seed: 0, snapshots, originalDue: Object.fromEntries(x.wordIds.map(id=>[id,saved[id]?.due ?? null])), tasks};
  return {...state, vocabulary:{settings,session}};
}
