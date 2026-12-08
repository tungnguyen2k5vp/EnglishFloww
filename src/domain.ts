import { seedCollections, words } from "./data.ts";
import type { AppState, Question, SavedWord, StudyEvent, Word, WordContext, SenseImage } from "./model.ts";
import { migrateVocabulary, validCard, validLog, validVocabulary } from "./vocabulary-migration.ts";
import { dayKey, vocabularyStats } from "./vocabulary-library.ts";
import { validTime } from "./vocabulary-scheduler.ts";
import { validExerciseDrafts } from "./exercise-practice.ts";
export { DAY, newSaved, schedule } from "./vocabulary-scheduler.ts";
export { dayKey } from "./vocabulary-library.ts";
export const STORAGE_KEY = "englishflow.v1";
export const initialState = (): AppState => ({
  version: 1,
  vocabularyVersion: 2,
  learningVersion: 1,
  profile: { name: "Bạn", goal: 15, level: "B1", theme: "light" },
  saved: {},
  collections: structuredClone(seedCollections),
  customWords: [],
  bookmarks: [],
  reading: {},
  media: {},
  searches: [],
  events: [],
});
export const normalize = (s: string) =>
  s
    .normalize("NFC")
    .replace(/[’ʼ]/gu, "'")
    .trim()
    .toLocaleLowerCase("en")
    .replace(/[.!?,;:]+$/g, "")
    .replace(/\s+/g, " ");
export function weakGrammarIds(state: AppState) {
  const latest=new Map(state.events.filter(e=>e.kind==="grammar").map(e=>[e.target,e]));
  return new Set([...latest.values()].filter(e=>e.score!==undefined&&e.total!==undefined&&e.total>0&&e.score/e.total<.8).map(e=>e.target));
}
export function questionAnswer(q: Question, input: string, mode: "choice" | "typed" | "gap" | "spelling") {
  const negatives: Record<string,string> = {"can't":"cannot","won't":"will not","shan't":"shall not","isn't":"is not","aren't":"are not","wasn't":"was not","weren't":"were not","don't":"do not","doesn't":"does not","didn't":"did not","haven't":"have not","hasn't":"has not","hadn't":"had not","couldn't":"could not","wouldn't":"would not","shouldn't":"should not","mustn't":"must not"};
  // ponytail: expand unambiguous speech contractions; provide 's/'d variants in acceptedAnswers when the lesson establishes their meaning.
  const spokenKey=(s:string)=>normalize(s).replace(/\b[a-z]+n't\b/g,w=>negatives[w]??w).replace(/\bi'm\b/g,"i am").replace(/\blet's\b/g,"let us").replace(/\b([a-z]+)'(re|ve|ll)\b/g,(_,w,end)=>w+" "+({re:"are",ve:"have",ll:"will"}[end as "re"|"ve"|"ll"])).replace(/\bcan not\b/g,"cannot").replace(/[.,!?;:“”"()[\]]/gu," ").replace(/\s+/g," ").trim();
  const key=mode==="typed"&&q.answer.includes(" ")?spokenKey:normalize;
  return [q.answer,...q.acceptedAnswers??[]].some(answer=>key(input)===key(answer));
}
export const event = (
  kind: StudyEvent["kind"],
  target: string,
  extra: Partial<StudyEvent> = {},
): StudyEvent => ({
  id: crypto.randomUUID(),
  at: Date.now(),
  kind,
  target,
  ...extra,
});
export function statistics(state: AppState, now = Date.now()) {
  const today = dayKey(now);
  const vocab = vocabularyStats(state, now);
  const reviews = state.events.filter((e) => e.kind === "review");
  const days = new Set(state.events.map((e) => dayKey(e.at)));
  const cursor = new Date(now);
  let streak = 0;
  if (!days.has(today)) cursor.setDate(cursor.getDate() - 1);
  while (days.has(dayKey(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  const seconds = state.events
    .filter((e) => e.kind === "time")
    .reduce((n, e) => n + (e.seconds ?? 0), 0);
  const todaySeconds = state.events
    .filter((e) => e.kind === "time" && dayKey(e.at) === today)
    .reduce((n, e) => n + (e.seconds ?? 0), 0);
  return {
    streak,
    seconds,
    todaySeconds,
    ...vocab,
    learned: vocab.started,
    accuracy: vocab.firstRate ?? (reviews.length
      ? Math.round(
          (reviews.filter((e) => e.correct).length / reviews.length) * 100,
        )
      : 0),
    reviews: reviews.length,
    completed: new Set(
      state.events
        .filter((e) => ["reading", "grammar", "listening"].includes(e.kind))
        .map((e) => e.target.split(":")[0]),
    ).size,
  };
}
function fail(): never {
  throw new Error(
    "Tệp dữ liệu không hợp lệ hoặc không đúng phiên bản EnglishFlow. Dữ liệu hiện tại chưa bị thay đổi.",
  );
}
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown, max = 500): v is string =>
  typeof v === "string" && v.length <= max;
const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0;
const level = (v: unknown) => ["A1", "A2", "B1", "B2"].includes(v as string);
const safeId = (v: unknown): v is string =>
  str(v, 100) &&
  v.length > 0 &&
  !Object.hasOwn(Object.prototype, v) && v !== "prototype";
export function validateImage(v: unknown): v is SenseImage {
  return record(v) && safeId(v.assetId) && str(v.alt,500) && ["literal","context"].includes(v.kind as string) && (v.caption === undefined || str(v.caption,1000));
}
export function validateContext(v: unknown): v is WordContext {
  return record(v) && ["article","media","book","sentence"].includes(v.kind as string) && safeId(v.id) && str(v.title,200) && str(v.en,5000) && !!v.en.trim() && (v.vi === undefined || str(v.vi,5000)) && (v.position === undefined || num(v.position));
}
export function validateWord(v: unknown): v is Word {
  return (
    record(v) &&
    safeId(v.id) &&
    str(v.term, 100) &&
    v.term.trim().length > 0 &&
    str(v.ipa, 150) &&
    str(v.pos, 50) &&
      str(v.meaning, 1000) &&
    str(v.example, 1000) &&
    level(v.level) &&
      str(v.topic, 100) &&
      [v.spellings,v.meanings].every(a => a === undefined || Array.isArray(a) && a.length <= 20 && a.every(t => str(t,500) && t.trim())) &&
      (v.source === undefined || str(v.source, 200)) &&
      (v.lemma === undefined || str(v.lemma, 100)) &&
      (v.lemmaId === undefined || safeId(v.lemmaId)) &&
      (v.definition === undefined || str(v.definition,1000)) &&
      (v.exampleVi === undefined || str(v.exampleVi,1000)) &&
      (v.image === undefined || validateImage(v.image)) &&
      (v.collocations === undefined || Array.isArray(v.collocations) && v.collocations.length <= 30 && v.collocations.every(s => str(s,200))) &&
      (v.ipaSource === undefined || str(v.ipaSource,500)) &&
      (v.audio === undefined || record(v.audio) && ["device-tts","human","synthetic"].includes(v.audio.kind as string) && str(v.audio.provider,200) && (v.audio.assetId === undefined || safeId(v.audio.assetId))) &&
      (v.pronunciations === undefined || Array.isArray(v.pronunciations) && v.pronunciations.length <= 20 && v.pronunciations.every(p => record(p) && str(p.ipa, 150) && str(p.region, 100)))
  );
}
export function validateState(value: unknown): AppState {
  if (!record(value) || value.version !== 1 || !record(value.profile)) fail();
  const legacy = value.vocabularyVersion === undefined;
  if (!legacy && value.vocabularyVersion !== 2) fail();
  if(value.learningVersion!==undefined&&value.learningVersion!==1)fail();
  const p = value.profile;
  if (
    !str(p.name, 60) ||
    !num(p.goal) ||
    (p.goal as number) < 5 ||
    (p.goal as number) > 120 ||
    !level(p.level) ||
    !["light", "dark", "system"].includes(p.theme as string) ||
    p.certificate !== undefined && !["General", "TOEIC", "IELTS"].includes(p.certificate as string) ||
    p.nativeLanguage !== undefined && !["vi", "en"].includes(p.nativeLanguage as string) ||
    p.interests !== undefined && (!Array.isArray(p.interests) || p.interests.length > 30 || !p.interests.every(x => str(x,100))) ||
    p.reminder !== undefined && (!record(p.reminder) || typeof p.reminder.enabled !== "boolean" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(p.reminder.time)) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(p.reminder.end)) || String(p.reminder.time) >= String(p.reminder.end))
  )
    fail();
  if (value.reader !== undefined) {
    const r = value.reader;
    if (!record(r) || !num(r.size) || (r.size as number) < 14 || (r.size as number) > 32 || !num(r.line) || (r.line as number) < 1.2 || (r.line as number) > 2.5 || !num(r.spacing) || (r.spacing as number) > 3 || !["sans","serif"].includes(r.font as string) || !["app","sepia","dark"].includes(r.theme as string)) fail();
  }
  if (value.annotations !== undefined && (!record(value.annotations) || Object.keys(value.annotations).length > 1000 || !Object.entries(value.annotations).every(([id, list]) => safeId(id) && Array.isArray(list) && list.length <= 100 && list.every(a => record(a) && num(a.position) && str(a.quote,1000) && str(a.note,2000))))) fail();
  if (value.notifications !== undefined && (!Array.isArray(value.notifications) || value.notifications.length > 200 || new Set(value.notifications.map(n => record(n) ? n.id : undefined)).size !== value.notifications.length || !value.notifications.every(n => record(n) && safeId(n.id) && ["review","plan"].includes(n.type as string) && str(n.title,100) && str(n.body,500) && validTime(n.at) && (n.readAt === undefined || validTime(n.readAt)) && ["review","plan"].includes(n.link as string)))) fail();
  if (value.tutor !== undefined) {
    const t = value.tutor;
    if (!record(t) || !["Linh","An","Mai"].includes(t.persona as string) || typeof t.translate !== "boolean" || !str(t.thread,100) || !Array.isArray(t.conversations) || t.conversations.length > 12 || !t.conversations.every(c => record(c) && safeId(c.id) && str(c.title,100) && str(c.scenario,1000) && validTime(c.at) && Array.isArray(c.messages) && c.messages.length <= 24 && c.messages.every(m => record(m) && ["user","assistant"].includes(m.role as string) && str(m.content,12000) && m.content.trim()))) fail();
  }
  if (value.webLinks !== undefined && (!Array.isArray(value.webLinks) || value.webLinks.length > 80 || !value.webLinks.every(link => record(link) && str(link.url,1500) && /^https:\/\//u.test(link.url) && str(link.title,150) && validTime(link.at) && typeof link.saved === "boolean"))) fail();
  if (value.dictionary !== undefined && (!record(value.dictionary) || !["vi","en"].includes(value.dictionary.language as string) || typeof value.dictionary.autoSpeak !== "boolean" || !["en-US","en-GB"].includes(value.dictionary.accent as string))) fail();
  if (value.flashcards !== undefined) {
    const f = value.flashcards;
    if (record(f) && !["frontImage", "frontExample", "frontMeaning"].every(k => f[k] === undefined || typeof f[k] === "boolean")) fail();
    if (!record(f) || !["word","meaning"].includes(f.front as string) || !["image","example","meaning","audioFront","audioBack"].every(k => typeof f[k] === "boolean") || !["flipSeconds","nextSeconds"].every(k => num(f[k]) && (f[k] as number) <= 60) || !Array.isArray(f.stars) || f.stars.length > 10000 || !f.stars.every(safeId) || !record(f.checkpoints) || Object.keys(f.checkpoints).length > 200 || !Object.entries(f.checkpoints).every(([id,c]) => safeId(id) && record(c) && safeId(c.wordId) && typeof c.flipped === "boolean" && Array.isArray(c.queue) && c.queue.length <= 10000 && c.queue.every(safeId) && new Set(c.queue).size === c.queue.length)) fail();
  }
  if (
    !Array.isArray(value.customWords) ||
    value.customWords.length > 10000 ||
    !value.customWords.every(validateWord)
  )
    fail();
  const ids = new Set(
    [...words, ...(value.customWords as Word[])].map((w) => w.id),
  );
  if (
    new Set((value.customWords as Word[]).map((w) => w.id)).size !==
      value.customWords.length ||
    (value.customWords as Word[]).some((w) =>
      words.some((seed) => seed.id === w.id),
    )
  )
    fail();
  if (
    !Array.isArray(value.collections) ||
    !value.collections.length ||
    !value.collections.every(
      (c) =>
        record(c) &&
        safeId(c.id) &&
        str(c.name, 80) &&
        c.name.trim().length > 0 &&
        str(c.description, 500) &&
        level(c.level) &&
        str(c.topic, 100) &&
        (c.exam === undefined || c.exam === "TOEIC" || c.exam === "IELTS") &&
        (c.stage === undefined || str(c.stage,80)) &&
        Array.isArray(c.wordIds) &&
        c.wordIds.every((id) => str(id) && ids.has(id)),
    )
  )
    fail();
  if (value.wordEdits !== undefined && (!record(value.wordEdits) || !Object.entries(value.wordEdits).every(([id,w]) => ids.has(id) && record(w) &&
      Object.keys(w).every(k => ["meaning","ipa","pos","example","image","definition","exampleVi"].includes(k)) && str(w.meaning,1000) && w.meaning.trim() && str(w.ipa,150) && str(w.pos,50) && str(w.example,1000) &&
      (w.image === undefined || validateImage(w.image)) && (w.definition === undefined || str(w.definition,1000)) && (w.exampleVi === undefined || str(w.exampleVi,1000))))) fail();
  const collectionIds = new Set(value.collections.map((c) => c.id));
  if (value.exerciseDrafts !== undefined && !validExerciseDrafts(value.exerciseDrafts)) fail();
  if (value.writing !== undefined && (!record(value.writing) || Object.keys(value.writing).length > 100 || !Object.entries(value.writing).every(([id, draft]) => safeId(id) && record(draft) && str(draft.text, 20000) && num(draft.elapsed) && (draft.elapsed as number) <= 604800 && (draft.submitted === undefined || typeof draft.submitted === "boolean") && (draft.checked === undefined || typeof draft.checked === "boolean")))) fail();
  if (value.vocabulary !== undefined && !validVocabulary(value.vocabulary, ids, collectionIds, legacy, validateWord)) fail();
  if (collectionIds.size !== value.collections.length || !record(value.saved))
    fail();
  for (const [id, c] of Object.entries(value.saved)) {
    if (
      !record(c) ||
      c.wordId !== id ||
      !ids.has(id) ||
      !(collectionIds.has(c.collectionId) || !legacy && c.collectionId === "") ||
      !str(c.note, 2000) ||
      c.contexts !== undefined && (!Array.isArray(c.contexts) || c.contexts.length > 10 || !c.contexts.every(validateContext)) ||
      !["due", "interval", "ease", "repetitions", "lapses", "added"].every(
        (k) => num(c[k]),
      ) ||
      (c.ease as number) < 1.3 || ![c.added,c.due].every(validTime) || !Number.isSafeInteger(c.repetitions) || !Number.isSafeInteger(c.lapses) || !legacy && !validCard(c as SavedWord)
    )
      fail();
  }
  if (
    !Array.isArray(value.bookmarks) ||
    !value.bookmarks.every((x) => str(x, 100)) ||
    !Array.isArray(value.searches) ||
    !value.searches.every((x) => str(x, 100))
  )
    fail();
  for (const key of ["reading", "media"])
    if (!record(value[key]) || !Object.values(value[key]).every(num)) fail();
  if (
    !Array.isArray(value.events) ||
    !value.events.every(
      (e) =>
        record(e) &&
        str(e.id, e.vocab ? 110 : 100) &&
        validTime(e.at) && validLog(e as StudyEvent) &&
        [
          "review",
          "reading",
          "listening",
          "grammar",
          "practice",
          "time",
        ].includes(e.kind as string) &&
        str(e.target, 200) &&
        (e.correct === undefined || typeof e.correct === "boolean") &&
        ["seconds", "score", "total"].every(
          (k) => e[k] === undefined || num(e[k]),
        ) &&
        (e.mistakes === undefined ||
          (Array.isArray(e.mistakes) &&
            e.mistakes.every((x: unknown) => str(x, 1000)))),
    )
  )
    fail();
  const state = value as AppState;
  if (legacy) return validateState(migrateVocabulary(state));
  if (new Set(state.events.map(e => e.id)).size !== state.events.length ||
      state.events.some(e => e.vocab && (!ids.has(e.target) || e.vocab.confused.some(id => !ids.has(id)))) ||
      state.collections.some(c => new Set(c.wordIds).size !== c.wordIds.length)) fail();
  return state.learningVersion===1?state:{...state,learningVersion:1};
}
export function parseVocabulary(text: string): Word[] {
  const data = JSON.parse(text);
  if (
    !Array.isArray(data) ||
    !data.length ||
    data.length > 10000 ||
    !data.every(validateWord) ||
    new Set(data.map((w) => w.id)).size !== data.length
  )
    throw new Error(
      "Cần một mảng JSON gồm các từ hợp lệ, tối đa 10.000 từ và không trùng ID.",
    );
  return data;
}
