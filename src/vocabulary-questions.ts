import type { AppState, Mistake, Observation, Question, Skill, VocabMode, VocabTask, Word } from "./model.ts";
import { englishFormCandidates, normalizeDictionaryInput } from "./english-morphology.ts";
import { wordIndex } from "./vocabulary-library.ts";

export const answerKey = (s: string) => normalizeDictionaryInput(s).replace(/[.!?,;:]+$/u, "").trim();
const regional = [["colour", "color"], ["favourite", "favorite"], ["neighbour", "neighbor"], ["centre", "center"], ["travelling", "traveling"], ["travelled", "traveled"], ["theatre", "theater"]];
const forms = (w: Word) => [w.term, ...(w.spellings ?? []), ...(regional.find(pair => pair.includes(answerKey(w.term))) ?? [])];
const meanings = (w: Word) => [w.meaning, ...(w.meanings ?? [])];
const escape = (s: string) => s.replace(/[.*+?^$\x7b\x7d()|[\]\\]/gu, "\\$&");
const posCodes: Record<string, string> = { noun: "N", "danh từ": "N", verb: "V", "động từ": "V", adjective: "A", "tính từ": "A", adverb: "R", "trạng từ": "R" };
export function contextGap(w: Word) {
  if (!w.term.trim() || !w.example) return;
  const [head, ...tail] = answerKey(w.term).split(" ");
  const suffix = tail.map(t => "\\s+" + escape(t)).join("");
  const pattern = new RegExp("(?<![\\p{L}\\p{N}'’-])(" + escape(head) + "|[a-z]+)" + suffix + "(?![\\p{L}\\p{N}'’-])", "giu");
  const code = posCodes[answerKey(w.pos)] ?? w.pos;
  const hits = [...w.example.matchAll(pattern)].filter(m => answerKey(m[1]) === head || englishFormCandidates(m[1]).some(f => f.lemma === head && f.pos === code));
  if (!hits.length || new Set(hits.map(m => answerKey(m[0]))).size !== 1) return;
  let prompt = w.example;
  for (const m of hits.reverse()) prompt = prompt.slice(0, m.index) + "______" + prompt.slice(m.index! + m[0].length);
  return { gap: prompt, solution: hits[0][0] };
}
export const contextPrompt = (word: Word) => contextGap(word)?.gap ?? "";
export const expectedAnswer = (task: VocabTask, w: Word) => task.solution ?? (task.mode === "meaning" || task.mode === "flashcard" ? w.meaning : w.term);
export const modeSkills: Record<VocabTask["mode"], Skill[]> = { intro: [], copy: [], meaning: ["recognition"], word: ["recognition"], listening: ["listening"], writing: ["wordRecall", "spelling"], dictation: ["dictation", "spelling"], context: ["context"], flashcard: ["meaningRecall"] };
export const choiceMode = (m: VocabTask["mode"]) => m === "meaning" || m === "word" || m === "listening";
export function seeded(seed: number) {
  let n = seed >>> 0;
  return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
}
export function shuffle<T>(list: T[], random: () => number) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
function buildBank(s: AppState) {
  const list = [...wordIndex(s).values()], senses = new Map<string, Word[]>(), pos = new Map<string, Word[]>();
  for (const w of list) {
    for (const [map, k] of [[senses, answerKey(w.term)], [pos, w.pos]] as const) {
      const rows = map.get(k); if (rows) rows.push(w); else map.set(k, [w]);
    }
  }
  return { list, senses, pos };
}
const banks = new WeakMap<Map<string,Word>, ReturnType<typeof buildBank>>();
export function question(s: AppState, w: Word, mode: VocabTask["mode"], random: () => number, peers: Word[] = [], confused: Word[] = []): VocabTask {
  const task = { wordId: w.id, mode };
  if (mode === "context") { const gap = contextGap(w); return gap ? { ...task, ...gap } : { ...task, mode: "writing" }; }
  if (!choiceMode(mode)) return task;
  const index = wordIndex(s);
  let bank = banks.get(index); if (!bank) { bank = buildBank(s); banks.set(index, bank); }
  const correct = expectedAnswer(task, w);
  const equivalents = new Set([w, ...(bank.senses.get(answerKey(w.term)) ?? [])].flatMap(meanings).map(answerKey));
  const seen = new Set([answerKey(correct)]);
  const blockedForms = new Set(forms(w).map(answerKey));
  const sample = (group: Word[]) => { const start = Math.floor(random() * group.length); return Array.from({ length: Math.min(32, group.length) }, (_, i) => group[(start + i) % group.length]); };
  const candidates = shuffle([...peers, ...sample(bank.pos.get(w.pos) ?? []), ...sample(bank.list)], random)
    .sort((a,b) => preference(b) - preference(a));
  function preference(v: Word) { return 3 * Number(v.pos === w.pos) + Number(v.level === w.level) + Number(v.topic === w.topic); }
  const options = [{ id: w.id, text: correct }];
  for (const other of [...confused,...candidates]) {
    const label = mode === "meaning" ? other.meaning : other.term, k = answerKey(label);
    if (!k || seen.has(k) || forms(other).some(f => blockedForms.has(answerKey(f))) || (bank.senses.get(answerKey(other.term)) ?? [other]).some(sense => meanings(sense).some(m => equivalents.has(answerKey(m))))) continue;
    seen.add(k); options.push({ id: other.id, text: label });
    if (options.length === 4) break;
  }
  if (options.length < 2) return { ...task, mode: mode === "meaning" ? "flashcard" : mode === "listening" ? "dictation" : "writing" };
  const ordered = shuffle(options, random);
  return { ...task, options: ordered.map(o => o.text), optionIds: ordered.map(o => o.id) };
}
export function vocabularyPracticeQuestion(s: AppState, w: Word, mode: "choice" | "gap" | "typed" | "spelling"): Question {
  let seed = 2166136261;
  for (const c of w.id) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  const task = question(s, w, "meaning", seeded(seed));
  const gap = contextGap(w);
  const answer = mode === "choice" ? w.meaning : mode === "gap" && gap ? gap.solution : w.term;
  return {
    id: `vocabulary-${mode}-${w.id}`, lessonId: w.id, type: mode === "choice" ? "choice" : mode === "gap" ? "gap" : "typed",
    prompt: mode === "choice" ? `Trong câu “${w.example}”, “${w.term}” có nghĩa là gì?`
      : mode === "gap" && gap ? gap.gap + (w.exampleVi ? ` — ${w.exampleVi}` : "")
      : mode === "spelling" ? `Nghe và viết từ có nghĩa là “${w.meaning}” (${w.pos}).`
      : `Viết từ tiếng Anh có nghĩa là “${w.meaning}” (${w.pos}).${gap ? ` Ngữ cảnh: ${gap.gap}` : ""}`,
    options: task.options ?? [w.meaning], answer,
    acceptedAnswers: mode === "choice" ? meanings(w) : mode === "gap" && gap ? [gap.solution] : forms(w),
    explanation: `${w.term} (${w.pos}): ${w.meaning}. ${w.definition ?? ""} ${w.example}${w.exampleVi ? ` — ${w.exampleVi}` : ""}`.trim(),
  };
}
function spellingError(input: string, target: string): string | undefined {
  if (Math.abs(input.length - target.length) > 1) return;
  let i = 0; while (i < input.length && input[i] === target[i]) i++;
  if (target.length === input.length + 1 && input.slice(i) === target.slice(i + 1)) return "Thiếu ký tự “" + target[i] + "”.";
  if (input.length === target.length + 1 && input.slice(i + 1) === target.slice(i)) return "Thừa ký tự “" + input[i] + "”.";
  if (input.length === target.length && input.slice(i + 1) === target.slice(i + 1)) return "Kiểm tra ký tự thứ " + (i + 1) + " (“" + target[i] + "”).";
  if (input[i] === target[i + 1] && input[i + 1] === target[i] && input.slice(i + 2) === target.slice(i + 2)) return "Hai ký tự liền nhau bị đảo vị trí.";
}
export function evaluate(task: VocabTask, word: Word, answer: string): Observation {
  const k = answerKey(answer), target = answerKey(expectedAnswer(task, word));
  const accepted = task.mode === "context" ? [target] : task.mode === "meaning" || task.mode === "flashcard" ? meanings(word) : forms(word);
  if (task.mode === "intro" || accepted.some(v => answerKey(v) === k)) return { correct: true };
  const i = task.options?.findIndex(v => answerKey(v) === k) ?? -1;
  const confused = i < 0 ? undefined : task.optionIds?.[i];
  const detail = !choiceMode(task.mode) && task.mode !== "flashcard" ? spellingError(k, target) : undefined;
  const error: Mistake = task.mode === "context" ? (k === answerKey(word.term) || englishFormCandidates(k).some(f => f.lemma === answerKey(word.term)) ? "form" : "context") :
    task.mode === "listening" || task.mode === "dictation" ? "listening" : detail ? "spelling" : task.mode === "meaning" || task.mode === "flashcard" ? "meaning" : "recall";
  return { correct: false, error, detail: detail ?? (error === "form" ? "Câu này cần dạng “" + expectedAnswer(task, word) + "”." : undefined), confused };
}
export function retryMode(mode: VocabTask["mode"], w: Word): VocabMode {
  switch (mode) {
    case "meaning": case "word": case "flashcard": case "context": return "writing";
    case "listening": return "dictation";
    case "dictation": return "listening";
    default: return contextGap(w) ? "context" : "word";
  }
}
