export type ExerciseLevel = "easy" | "hard";

const word = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

export function exerciseAnswer(text: string) {
  return (text.normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'").match(word) ?? []).join(" ");
}

export function exerciseBlanks(text: string, mode: "gap" | "phrase", level: ExerciseLevel) {
  const words = [...text.matchAll(word)];
  const length = mode === "gap" ? 1 : level === "easy" ? 2 : 3;
  const step = level === "easy" ? 9 : 5;
  // ponytail: choose predictable transcript spans; curate blank locations when lessons include authored prompts.
  return words.flatMap((match, index) => {
    if (index % step !== Math.min(2, Math.max(0, words.length - length))) return [];
    const first = mode === "gap" ? words.slice(index, index + 3).find(candidate => candidate[0].length >= 3) ?? match : match;
    const last = mode === "gap" ? first : words[Math.min(index + length - 1, words.length - 1)];
    const start = first.index!;
    const end = last.index! + last[0].length;
    return [{ start, end, answer: text.slice(start, end) }];
  });
}



export type ExerciseMode = "gap" | "phrase" | "transcript" | "dictation" | "shadow";
export type ExerciseAttempt = { id: string; answers: Record<number, string>; index: number; revealed: boolean };
const exerciseModes = ["gap", "phrase", "transcript", "dictation", "shadow"];

export function isExerciseMode(value: unknown): value is ExerciseMode {
  return typeof value === "string" && exerciseModes.includes(value);
}

export function parseExerciseAttempt(value: string | undefined): ExerciseAttempt | undefined {
  if (!value || value.length > 150_000) return;
  try {
    const saved = JSON.parse(value);
    if (saved && typeof saved.id === "string" && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(saved.id) &&
        Number.isSafeInteger(saved.index) && saved.index >= 0 && saved.index <= 500 && typeof saved.revealed === "boolean" &&
        saved.answers && typeof saved.answers === "object" && !Array.isArray(saved.answers) &&
        Object.keys(saved.answers).length <= 500 &&
        Object.entries(saved.answers).every(([i, answer]) => /^(0|[1-9]\d{0,2})$/.test(i) && typeof answer === "string" && answer.length <= 3000)) {
      return saved;
    }
  } catch { /* Reject incomplete or damaged draft payloads. */ }
}

export function validExerciseDrafts(value: unknown): value is Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const records = Object.entries(value);
  return records.length <= 5000 && records.every(([key, draft]) => {
    const match = /^([a-z\d_-]{1,100}):(easy|hard)(?:\.(gap|phrase|transcript|dictation|shadow))?$/i.exec(key);
    return match && typeof draft === "string" && (match[3] ? Boolean(parseExerciseAttempt(draft)) : isExerciseMode(draft));
  });
}
