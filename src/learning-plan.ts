import { articles, grammarLessons, mediaLessons } from "./data.ts";
import { queue, dayKey, defaultVocabSettings } from "./vocabulary-library.ts";
import type { AppState } from "./model.ts";

export function dailyPlan(state: AppState, now = Date.now()) {
  const today = state.events.filter(e => dayKey(e.at) === dayKey(now));
  const day = new Date(now);
  const index = Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86400000);
  const choose = <T extends { level: string }>(items: T[]) => { const matching = items.filter(a => a.level === state.profile.level); const list = matching.length ? matching : items; return list[index % list.length]; };
  const article = choose(articles), audio = choose(mediaLessons), grammar = choose(grammarLessons);
  const q = queue(state,null,now), settings = state.vocabulary?.settings ?? defaultVocabSettings();
  const reviewed = q.uniqueToday, due = q.due.length;
  const remaining = Math.min(q.reviewBudget,due) + Math.min(q.newBudget,q.fresh.length);
  const target = Math.min(settings.fresh.limit, reviewed + remaining);
  const completed = (kind: string, id: string) => today.some(e => e.kind === kind && e.target.split(":")[0] === id);
  return [
    { id: "vocabulary", title: `Học hoặc ôn ${target} từ`, detail: `${reviewed}/${target} từ đã trả lời · ${due} từ đến hạn · khoảng ${Math.ceil((Math.min(q.reviewBudget,due)*30+Math.min(q.newBudget,q.fresh.length)*60)/60)} phút`, page: due && q.reviewBudget ? "review" : "learn", target: undefined, done: target > 0 && reviewed >= target },
    { id: "reading", title: "Đọc và kiểm tra hiểu", detail: article.title, page: "reading", target: article.id, done: completed("reading", article.id) },
    { id: "listening", title: "Nghe và làm câu hỏi", detail: audio.title, page: "listening", target: audio.id, done: completed("listening", audio.id) },
    { id: "grammar", title: "Một điểm ngữ pháp", detail: grammar.title, page: "grammar", target: grammar.id, done: completed("grammar", grammar.id) },
    { id: "practice", title: "Viết hoặc nói một chút", detail: "Nộp một bài viết hoặc hoàn thành một bài luyện nói", page: "writing", target: undefined, done: today.some(e => e.kind === "practice" && /^(writing:|shadowing:)/u.test(e.target)) },
  ] as const;
}
