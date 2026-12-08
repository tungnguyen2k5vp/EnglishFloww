import { articles, grammarLessons, mediaLessons } from "./data.ts";
import { queue, dayKey, defaultVocabSettings } from "./vocabulary-library.ts";
import type { AppState } from "./model.ts";

export function dailyPlan(state: AppState, now = Date.now()) {
  const today = state.events.filter(e => dayKey(e.at) === dayKey(now));
  const day = new Date(now);
  const index = Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86400000);
  const choose = <T extends { level: string }>(items: T[]) => { const matching = items.filter(a => a.level === state.profile.level); const list = matching.length ? matching : items; return list[index % list.length]; };
  const article = choose(articles), audio = choose(mediaLessons.filter(m=>m.type==="audio"&&m.segments.at(-1)!.end>=60)), grammar = choose(grammarLessons);
  const q = queue(state,null,now), settings = state.vocabulary?.settings ?? defaultVocabSettings();
  const due = q.due.length;
  const target = Math.min(settings.fresh.limit, q.newToday + Math.min(q.newBudget,q.fresh.length));
  const reviewTarget = Math.min(settings.review.limit,q.reviewToday + Math.min(q.reviewBudget,due));
  const completed = (kind: string, id: string) => today.some(e => e.kind === kind && e.target.split(":")[0] === id);
  return [
    { id: "vocabulary", title: target ? `Học ${target} từ mới` : "Xem kế hoạch học từ mới", detail: target ? `${Math.min(q.newToday,target)}/${target} từ đã học` : "Hôm nay chưa có từ mới trong hàng học", page: "learn", target: undefined, done: target > 0 && q.newToday >= target },
    { id: "reading", title: "Đọc và kiểm tra hiểu", detail: article.title, page: "reading", target: article.id, done: completed("reading", article.id) },
    { id: "listening", title: "Nghe và làm câu hỏi", detail: audio.title, page: "listening", target: audio.id, done: completed("listening", audio.id) },
    { id: "grammar", title: "Một điểm ngữ pháp", detail: grammar.title, page: "grammar", target: grammar.id, done: completed("grammar", grammar.id) },
    { id: "practice", title: "Viết hoặc nói một chút", detail: "Nộp một bài viết hoặc hoàn thành một bài luyện nói", page: "writing", target: undefined, done: today.some(e => e.kind === "practice" && /^(writing:|shadowing:)/u.test(e.target)) },
    ...(reviewTarget ? [{ id: "review", title: `Ôn ${reviewTarget} từ`, detail: `${Math.min(q.reviewToday,reviewTarget)}/${reviewTarget} từ đã ôn · ${due} từ đến hạn`, page:"review" as const,target:undefined,done:q.reviewToday>=reviewTarget }] : []),
  ] as const;
}
