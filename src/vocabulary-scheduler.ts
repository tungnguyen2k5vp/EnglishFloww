import type { Rating, SavedWord, Skill, SkillEvidence } from "./model.ts";

export const DAY = 86_400_000;
export const MAX_DATE = 8_640_000_000_000_000;
export const validTime = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= MAX_DATE;
export const isDue = (card: SavedWord | undefined, now: number) => !!card && !card.suspended && card.phase !== "NEW" && card.due <= now;

export function newSaved(wordId: string, collectionId: string, now = Date.now()): SavedWord {
  if (!validTime(now)) throw Error("Ngày lưu từ không hợp lệ.");
  return { wordId, collectionId, note: "", due: now, interval: 0, ease: 2.5, repetitions: 0, lapses: 0, added: now, phase: "NEW", algorithm: 2 };
}

// SM-2 quality 1/3/4/5. Acquisition and lapse recovery use a separate short step.
export function schedule(card: SavedWord, quality: Rating, now = Date.now(), maxDays = 365): SavedWord {
  if (!validTime(now) || ![1, 3, 4, 5].includes(quality) || !Number.isInteger(maxDays) || maxDays < 1 || maxDays > 3650) throw Error("Thông số lịch ôn không hợp lệ.");
  if (card.suspended) return card;
  const at = Math.max(now, card.lastReview ?? 0);
  const failed = quality === 1;
  const ease = Math.max(1.3, card.ease + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  const lapse = failed && card.phase === "REVIEW";
  const short = card.phase === "NEW" || failed || card.phase !== "REVIEW" && quality === 3;
  const repetitions = short ? 0 : card.repetitions + 1;
  const interval = short ? 10 / 1440 : Math.min(maxDays, repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.max(1, Math.round(card.interval * card.ease)));
  const due = at + Math.round(interval * DAY);
  if (!validTime(due) || due <= at) throw Error("Đồng hồ thiết bị nằm ngoài phạm vi lập lịch.");
  return { ...card, phase: short ? lapse || card.phase === "RELEARNING" ? "RELEARNING" : "LEARNING" : "REVIEW",
    algorithm: 2, startedAt: card.startedAt ?? at, lastReview: at, ease, interval, repetitions, due, lapses: card.lapses + Number(lapse) };
}

export const skillLabels = { recognition: "Nhận diện nghĩa", meaningRecall: "Tự nhớ nghĩa", wordRecall: "Tự nhớ từ", spelling: "Chính tả", listening: "Nhận diện qua nghe", dictation: "Nghe và viết", context: "Dùng trong câu" } satisfies Record<Skill, string>;
export const masteryLabels = { new: "Chưa học", learning: "Đang học", reinforcing: "Đang củng cố", good: "Nhớ tốt", mastered: "Thành thạo", due: "Cần ôn lại", difficult: "Hay nhầm" };
export function skillLevel(e: SkillEvidence | undefined, now: number) {
  if (!e || !e.attempts) return 0;
  if (e.misses || e.lastHit === undefined) return 1;
  const age = Math.max(0, now - e.lastHit);
  if (age > 30 * DAY) return 1;
  if (e.spaced >= 2 && age <= 14 * DAY) return 3;
  return e.spaced >= 1 ? 2 : 1;
}
export const difficult = (card?: SavedWord) => !!card && (card.lapses >= 3 || Object.values(card.skills ?? {}).some(e => e.misses >= 3));
export function mastery(card: SavedWord | undefined, now = Date.now()): keyof typeof masteryLabels {
  if (!card || card.phase === "NEW" && !Object.keys(card.skills ?? {}).length) return "new";
  if (difficult(card)) return "difficult";
  if (card.phase === "RELEARNING" || isDue(card, now) && card.due < now - DAY) return "due";
  const scores = (["meaningRecall", "wordRecall", "dictation", "context"] as const).map(k => skillLevel(card.skills?.[k], now));
  if (scores.filter(n => n === 3).length >= 2) return "mastered";
  if (scores.some(n => n >= 2)) return "good";
  return card.phase === "REVIEW" || scores.some(Boolean) ? "reinforcing" : "learning";
}
