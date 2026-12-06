import { words } from "./data.ts";
import type { AppState, Collection, Focus, SavedWord, StudyKind, VocabSettings, Word, WordContext } from "./model.ts";
import { difficult, isDue, mastery, newSaved } from "./vocabulary-scheduler.ts";
import { normalizeDictionaryInput as key } from "./english-morphology.ts";

export const defaultVocabSettings = (): VocabSettings => ({
  fresh: { limit: 5, writing: 2, listening: 1, word: 1, meaning: 1 },
  review: { limit: 5, writing: 1, listening: 1, word: 1, meaning: 1 },
  firstWriting: true, random: false, autoAudio: false, context: false,
  dailyNew: 10, dailyReview: 50, maxInterval: 365, pauseBacklog: true,
});
export function dayKey(at: number) {
  const d = new Date(at);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}
const indexes = new WeakMap<Word[], { edits: AppState['wordEdits']; byId: Map<string, Word> }>();
export function wordIndex(s: AppState) {
  const cached = indexes.get(s.customWords);
  if (cached && cached.edits === s.wordEdits) return cached.byId;
  const byId = new Map([...words,...s.customWords].map(w => {
    const edit = s.wordEdits?.[w.id];
    return [w.id, edit ? {...w,...edit, pronunciations:edit.ipa === w.ipa ? w.pronunciations : []} : w];
  }));
  indexes.set(s.customWords,{edits:s.wordEdits,byId});
  return byId;
}
export const vocabWords = (s: AppState) => [...wordIndex(s).values()];
export function addCatalogPack(s: AppState, pack: Collection) {
  const existing=s.collections.find(c=>c.id===pack.id),index=wordIndex(s);
  return mergeWords(s,pack.wordIds.map(id=>{const word=index.get(id);if(!word)throw Error("Bộ từ có mục không còn trong danh mục.");return word;}),existing??structuredClone(pack),false);
}
export function collectionWords(s: AppState, id: string | null) {
  const members = id ? s.collections.find(c => c.id === id)?.wordIds ?? [] : [...s.collections.flatMap(c => c.wordIds), ...Object.keys(s.saved)];
  const index = wordIndex(s);
  return [...new Set(members)].map(k => index.get(k)).filter((w): w is Word => !!w);
}
const posAliases:Record<string,string>={"danh từ":"noun",n:"noun","động từ":"verb",v:"verb","tính từ":"adjective",a:"adjective","trạng từ":"adverb",r:"adverb"};
export const senseKey = (w: Word) => JSON.stringify([key(w.term), posAliases[key(w.pos)]??key(w.pos), key(w.meaning)]);
export function mergeWords(s: AppState, incoming: Word[], collection: Collection, saveCards: boolean) {
  const index = new Map(wordIndex(s)), senses = new Map([...index.values()].map(w => [senseKey(w), w]));
  const customWords = [...s.customWords], members = new Set(collection.wordIds), saved = { ...s.saved };
  for (const w of incoming) {
    const sameId = index.get(w.id), sense = senseKey(w);
    const original=words.find(v=>v.id===w.id)??s.customWords.find(v=>v.id===w.id);
    if (sameId && senseKey(sameId) !== sense && (!original||senseKey(original)!==sense)) throw Error("ID đã thuộc về nghĩa khác: " + w.term);
    const entry = sameId ?? senses.get(sense) ?? w;
    if (!index.has(entry.id)) { index.set(entry.id, entry); senses.set(sense, entry); customWords.push(entry); }
    members.add(entry.id);
    if (saveCards) saved[entry.id] ??= newSaved(entry.id, collection.id);
  }
  if (customWords.length > 10000) throw Error("Thư viện cá nhân hỗ trợ tối đa 10.000 mục từ.");
  const updated = { ...collection, wordIds: [...members] };
  return { ...s, saved, customWords, collections: s.collections.some(c => c.id === collection.id) ? s.collections.map(c => c.id === collection.id ? updated : c) : [...s.collections, updated] };
}
export function saveWord(s: AppState, w: Word, id: string, context?: WordContext) {
  const folder = s.collections.find(c => c.id === id);
  if (!folder) throw Error("Bộ từ đã thay đổi.");
  const next = mergeWords(s, [w], folder, true);
  if (!context) return next;
  const canonical = wordIndex(next).get(w.id) ?? [...wordIndex(next).values()].find(v => senseKey(v) === senseKey(w));
  if (!canonical || !next.saved[canonical.id]) return next;
  const card = next.saved[canonical.id], contexts = card.contexts ?? [];
  if (contexts.some(c => c.id === context.id && c.en === context.en && c.position === context.position)) return next;
  return {...next,saved:{...next.saved,[canonical.id]:{...card,contexts:[...contexts,context].slice(-10)}}};
}
export function removeMember(s: AppState, id: string, wordId?: string): AppState {
  if (!wordId && s.collections.length === 1) return s;
  const collections = wordId ? s.collections.map(c => c.id === id ? { ...c, wordIds: c.wordIds.filter(w => w !== wordId) } : c) : s.collections.filter(c => c.id !== id);
  const saved = { ...s.saved };
  for (const card of Object.values(saved)) if (card.collectionId === id && (!wordId || wordId === card.wordId)) {
    saved[card.wordId] = { ...card, collectionId: collections.find(c => c.wordIds.includes(card.wordId))?.id ?? "" };
  }
  const x = s.vocabulary?.session;
  if (x?.collectionId === id) {
    if (!wordId) return { ...s, saved, collections, vocabulary: { ...s.vocabulary!, session: { ...x, collectionId: "", paused: true } } };
    return excludeFromSession({ ...s, collections, saved }, wordId);
  }
  return { ...s, collections, saved };
}
export function excludeFromSession(s: AppState, id: string): AppState {
  const x = s.vocabulary?.session;
  if (!x || x.committed.includes(id) || !x.tasks.slice(x.index).some(t => t.wordId === id)) return s;
  const index = x.index + Number(x.tasks[x.index]?.wordId === id);
  const tasks = x.tasks.filter((t, i) => i < index || t.wordId !== id);
  const moved = index !== x.index;
  return { ...s, vocabulary: { ...s.vocabulary!, session: { ...x, index, tasks, ...(moved ? { checked: false, correct: false, answer: "" } : {}), skipped: [...new Set([...x.skipped, id])] } } };
}
export function toggleSuspend(s: AppState, id: string): AppState {
  const card = s.saved[id]; if (!card) return s;
  const next = { ...s, saved: { ...s.saved, [id]: { ...card, suspended: !card.suspended } } };
  return card.suspended ? next : excludeFromSession(next, id);
}
export function weakWords(s: AppState, pool: Word[], focus: Focus = "mistakes") {
  const match = new Set<string>();
  for (const e of s.events) {
    if (!e.vocab?.errors.length) continue;
    const tested = Object.values(s.saved[e.target]?.skills ?? {});
    if (tested.length && tested.every(skill => skill.last > e.at && !skill.misses && skill.spaced >= 1)) continue;
    if (focus === "confusion") { if (e.vocab.confused.length) { match.add(e.target); for (const id of e.vocab.confused) match.add(id); } }
    else if (focus === "mistakes" && e.vocab.errors.length) match.add(e.target);
    else if (focus === "spelling" && e.vocab.errors.includes("spelling") || focus === "listening" && e.vocab.errors.includes("listening")) match.add(e.target);
  }
  return pool.filter(w => !s.saved[w.id]?.suspended && (match.has(w.id) || (focus === "lapses" ? (s.saved[w.id]?.lapses ?? 0) > 0 : focus === "mistakes" && difficult(s.saved[w.id]))));
}
export function queue(s: AppState, id: string | null, now = Date.now()) {
  const settings = s.vocabulary?.settings ?? defaultVocabSettings();
  const today = dayKey(now), newIds = new Set<string>(), reviewed = new Set<string>();
  let reviewCount = 0;
  for (const e of s.events) if (e.kind === "review" && dayKey(e.at) === today) {
    if (e.vocab?.prior !== "NEW") reviewCount++;
    (e.vocab?.prior === "NEW" ? newIds : reviewed).add(e.target);
  }
  const pool = collectionWords(s, id).filter(w => w.meaning.trim() && !s.saved[w.id]?.suspended);
  const fresh = pool.filter(w => !s.saved[w.id] || s.saved[w.id].phase === "NEW");
  const due = pool.filter(w => isDue(s.saved[w.id], now)).sort((a, b) => Number(s.saved[b.id].phase === "RELEARNING") - Number(s.saved[a.id].phase === "RELEARNING") || s.saved[a.id].due - s.saved[b.id].due || a.id.localeCompare(b.id));
  const totalDue = id ? Object.values(s.saved).filter(c => isDue(c, now)).length : due.length;
  const newBudget = settings.pauseBacklog && totalDue > settings.dailyReview ? 0 : Math.max(0, settings.dailyNew - newIds.size);
  const reviewBudget = Math.max(0, settings.dailyReview - reviewCount);
  return { pool, fresh, due, newBudget, reviewBudget, uniqueToday: new Set([...newIds,...reviewed]).size, newToday: newIds.size, reviewToday: reviewed.size, overdue: due.filter(w => dayKey(s.saved[w.id].due) < today).length };
}
export function eligibleWords(s: AppState, id: string | null, kind: StudyKind, now = Date.now(), focus?: Focus) {
  const q = queue(s, id, now);
  if (kind === "learn") return q.newBudget > 0 ? q.fresh : [];
  if (kind === "review") return q.due.slice(0, q.reviewBudget);
  if (kind === "early") return q.pool.filter(w => s.saved[w.id]?.phase && s.saved[w.id].phase !== "NEW" && !isDue(s.saved[w.id], now));
  return focus && focus !== "flashcard" ? weakWords(s, q.pool, focus) : q.pool;
}
export function vocabularyStats(s: AppState, now = Date.now(), id: string | null = null) {
  const q = queue(s, id, now), all = collectionWords(s, id), ids = new Set(all.map(w => w.id));
  const cards = all.map(w => s.saved[w.id]).filter((c): c is SavedWord => !!c);
  const levels = cards.map(c => mastery(c, now));
  const logs = s.events.filter(e => e.vocab && ids.has(e.target));
  const totals = logs.reduce((a, e) => { const v = e.vocab!; a.first += v.first; a.hits += v.hits; a.retries += v.retries; a.recovered += v.recovered; return a; }, { first: 0, hits: 0, retries: 0, recovered: 0 });
  const reviews = logs.filter(e => e.kind === "review" && e.vocab?.prior === "REVIEW");
  const pct = (n: number, d: number) => d ? Math.round(100 * n / d) : null;
  return { total: all.length, unstarted: all.length - cards.filter(c => c.phase !== "NEW").length, started: cards.filter(c => c.phase !== "NEW").length,
    due: q.due.length, overdue: q.overdue, newToday: q.newToday, reviewToday: q.reviewToday,
    reinforcing: levels.filter(l => l === "reinforcing").length, mastered: levels.filter(l => l === "mastered").length,
    weak: weakWords(s, all).length, firstRate: pct(totals.hits, totals.first), retryRate: pct(totals.recovered, totals.retries),
    retention: pct(reviews.filter(e => e.correct).length, reviews.length),
    vocabSeconds: s.events.filter(e => e.kind === "time" && e.target === "vocabulary" && dayKey(e.at) === dayKey(now)).reduce((n,e) => n + (e.seconds ?? 0), 0) };
}
