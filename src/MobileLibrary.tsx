import { ContentPhoto } from "./ContentPhoto";
import { ContentCredits } from "./ContentCredits";
import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronRight, Headphones, Languages, Search, Volume2 } from "lucide-react";
import { mediaLessons } from "./data";
import { allWords, BookmarkButton, Empty, Quiz, Scene, TextLookup, useTranscriptFollow } from "./components";
import { AudioDock } from "./MobileDetails";
import { useStore } from "./store";
import type { Navigate } from "./MobileApp";
import { DICTIONARY_HEADWORDS } from "./dictionary-service";
import { useDictionarySearch } from "./useDictionarySearch";
import { VideoPractice } from "./VideoPractice";
import { saveWord, wordIndex } from "./vocabulary-library";
import type { LookupHandler, MediaLesson, Segment, WordContext } from "./model";
import "./listening-detail.css";

export function PhoneDictionary({ onLookup, initialQuery = "" }: { onLookup: (term: string) => void; initialQuery?:string }) {
  const { state, update } = useStore();
  const [query, setQuery] = useState(initialQuery);
  const dictionary = allWords(state);
  const {results,loading,error,retry} = useDictionarySearch(dictionary,query);
  return <><form className="phone-search" onSubmit={e => { e.preventDefault(); if (query.trim()) onLookup(query.trim()); }}><Search /><input autoComplete="off" aria-label="Tìm từ điển" maxLength={100} placeholder="Nhập từ hoặc cụm tiếng Anh" value={query} onChange={e => setQuery(e.target.value)} /><button type="submit" aria-label="Tra cứu từ điển"><ArrowRight /></button></form>{state.searches.length > 0 && <><div className="row between"><h3>Gần đây</h3><button className="text-button" onClick={() => update(s => ({ ...s, searches: [] }))}>Xóa lịch sử</button></div><div className="phone-chips">{state.searches.map(term => <button key={term} onClick={() => onLookup(term)}>{term}</button>)}</div></>}<p className="phone-intro">{DICTIONARY_HEADWORDS.toLocaleString("vi-VN")} mục từ Anh–Việt ngoại tuyến</p><p className="phone-footnote">Từ điển Skypedia · CC BY-SA 4.0. <a href="/dictionary/attribution.html" target="_blank" rel="noreferrer">Nguồn và giấy phép</a></p>{loading && <p role="status">Đang tra từ…</p>}{error && <p role="alert">{error}<button className="text-button" onClick={retry}>Thử lại</button></p>}<div className="phone-dictionary-results">{results.map(w => <button key={w.id} onClick={() => onLookup(w.term)}><span><strong>{w.term}</strong><small>{w.ipa} · {w.pos}</small><p>{w.meaning}</p></span><ChevronRight size={20} /></button>)}</div>{!loading && !error && !results.length && <Empty title="Chưa tìm thấy từ">Kiểm tra chính tả hoặc thêm từ và nghĩa vào bộ từ cá nhân.</Empty>}</>;
}

const books = [
  { id: "pinocchio", title: "Pinocchio", author: "Carlo Collodi", category: "Adventure", color: "#1b6680", symbol: "P" },
  { id: "david-copperfield", title: "David Copperfield", author: "Charles Dickens", category: "Classic", color: "#a84d38", symbol: "D" },
  { id: "alice", title: "Alice’s Adventures in Wonderland", author: "Lewis Carroll", category: "Adventure", color: "#4f6540", symbol: "A" },
];
export function BookShelf({ navigate, filter = "" }: { navigate: Navigate; filter?: string }) {
  return <div className="book-shelf">{books.filter(b => (b.title + " " + b.author + " " + b.category).toLowerCase().includes(filter.toLowerCase())).map(b => <button key={b.id} onClick={() => navigate("books", b.id)}><div className="book-jacket" style={{ background: b.color }}><small>CLASSIC LITERATURE</small><span>{b.symbol}</span><strong>{b.title}</strong><small>{b.author}</small></div><strong>{b.title}</strong><small>{b.author}</small></button>)}</div>;
}

const audioTabs = [
  ["all", "Tất cả"], ["audio", "Bài nghe"], ["sentence", "Luyện câu"], ["recent", "Đã nghe"],
] as const;
const audioTopics = [...new Set(mediaLessons.map(m => m.topic))];
const audioLevels = ["A1", "A2", "B1", "B2"];
const catalogKey = "englishflow.listening-filters";
const catalogDefaults = { query: "", type: "all", level: "", topic: "", limit: 18 };
function readCatalog() {
  try {
    const stored = JSON.parse(localStorage.getItem(catalogKey) ?? "{}");
    return {
      query: typeof stored.query === "string" ? stored.query.slice(0, 100) : "",
      type: audioTabs.some(([type]) => stored.type === type) ? String(stored.type) : "all",
      level: audioLevels.includes(stored.level) ? String(stored.level) : "",
      topic: audioTopics.includes(stored.topic) ? String(stored.topic) : "",
      limit: Number.isInteger(stored.limit) ? Math.max(18, Math.min(mediaLessons.length, stored.limit)) : 18,
    };
  } catch { return catalogDefaults; }
}

export function PhoneMedia({ id, navigate, onLookup }: { id: string | null; navigate: Navigate; onLookup: LookupHandler }) {
  const lesson = mediaLessons.find(m => m.id === id);
  if (id === "video" || lesson?.type === "video") return <VideoPractice id={id} navigate={navigate} onLookup={onLookup} />;
  if (lesson) return <MediaDetail key={lesson.id} lesson={lesson} navigate={navigate} onLookup={onLookup} />;
  if (id) return <Empty title="Không tìm thấy bài nghe"><button className="button" onClick={() => navigate("listening")}>Về danh sách bài nghe</button></Empty>;
  return <AudioCatalog navigate={navigate} />;
}

function AudioCatalog({ navigate }: { navigate: Navigate }) {
  const { state } = useStore();
  const [filters, setFilters] = useState(readCatalog);
  const { query, type, level, topic, limit } = filters;
  const change = (patch: Partial<typeof catalogDefaults>) => setFilters({ ...filters, limit: 18, ...patch });
  useEffect(() => {
    try { localStorage.setItem(catalogKey, JSON.stringify(filters)); }
    catch { /* Filters remain usable without local storage. */ }
  }, [filters]);
  const list = mediaLessons.filter(m => {
    if ((level && m.level !== level) || (topic && m.topic !== topic)) return false;
    if (type === "recent" && !(state.media[m.id] > 0 || state.events.some(e => e.kind === "listening" && e.target === m.id))) return false;
    const short = (m.segments.at(-1)?.end ?? 0) < 10;
    if ((type === "sentence" && (m.type !== "audio" || !short)) || (type === "audio" && (m.type !== "audio" || short))) return false;
    return (m.title + " " + m.topic).toLowerCase().includes(query.trim().toLowerCase());
  });
  return <>
    <label className="phone-search"><Search /><input aria-label="Tìm bài nghe và video" placeholder="Tìm kiếm" maxLength={100} value={query} onChange={e => change({ query: e.target.value })} /></label>
    <div className="library-filters">
      <label className="field">Trình độ<select aria-label="Trình độ bài nghe" value={level} onChange={e => change({ level: e.target.value })}><option value="">Tất cả</option>{audioLevels.map(l => <option key={l}>{l}</option>)}</select></label>
      <label className="field">Chủ đề<select aria-label="Chủ đề bài nghe" value={topic} onChange={e => change({ topic: e.target.value })}><option value="">Tất cả</option>{audioTopics.map(t => <option key={t}>{t}</option>)}</select></label>
    </div>
    <div className="phone-chips">
      {audioTabs.map(([value, name]) => <button key={value} aria-pressed={type === value} className={type === value ? "active" : ""} onClick={() => change({ type: value })}>{name}</button>)}
      <button onClick={() => navigate("listening", "video")}>Video</button>
    </div>
    <div className="media-catalog">{list.slice(0, limit).map(m => <button key={m.id} onClick={() => navigate("listening", m.id)}>
      {m.image ? <ContentPhoto image={m.image} /> : <Scene kind={m.scene} />}
      <span><small>{m.type === "video" ? "Video" : (m.segments.at(-1)?.end ?? 0) < 10 ? "Luyện câu" : "Bài nghe"} · {m.level}</small>
        <strong>{m.title}</strong><p>{m.description}</p><small>{m.duration} · {m.topic}{state.media[m.id] > 0 ? " · Nghe tiếp" : ""}</small></span><ChevronRight size={18} />
    </button>)}</div>
    {limit < list.length && <button className="button full" onClick={() => change({ limit: limit + 18 })}>Xem thêm ({list.length - limit})</button>}
    {!list.length && <Empty title="Chưa tìm thấy nội dung">{type === "recent" ? "Bài nghe có tiến độ xuất hiện ở đây." : "Thử từ khóa hoặc bộ lọc khác."}</Empty>}
  </>;
}

function MediaDetail({ lesson, navigate, onLookup }: { lesson: MediaLesson; navigate: Navigate; onLookup: LookupHandler }) {
  const { id, segments } = lesson;
  const { state, update, notice } = useStore();
  const [time, setTime] = useState(state.media[id] ?? 0);
  const [translation, setTranslation] = useState(true);
  const [overrides, setOverrides] = useState<Record<number, boolean>>({});
  const [quiz, setQuiz] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [folder, setFolder] = useState(state.collections[0]?.id ?? "");
  const active = segments.findIndex(s => time >= s.start && time < s.end);
  const [follow, setFollow] = useTranscriptFollow(active, ".phone-transcript section.active");
  const index = wordIndex(state);
  const targets = (lesson.targetWordIds ?? []).flatMap(id => {
    const word = index.get(id);
    return word ? [word] : [];
  });
  const lastQuiz = state.events.filter(e => e.kind === "listening" && e.target === id && e.total !== undefined).at(-1);
  const context = (s: Segment): WordContext => ({ kind: "media", id, title: lesson.title, en: s.en, vi: s.vi, position: s.start });

  function saveTargets() {
    const selected = targets.filter(word => chosen.includes(word.id));
    if (update(s => selected.reduce((next, word) => {
      const forms = [word.term, ...(word.spellings ?? [])].map(form => form.toLowerCase());
      const segment = segments.find(segment => forms.some(form => segment.en.toLowerCase().includes(form)));
      return saveWord(next, word, folder, segment ? context(segment) : undefined);
    }, s))) {
      setChosen([]);
      notice(`Đã lưu ${selected.length} mục từ.`);
    }
  }

  return <div className="phone-media-detail with-audio-dock">
    <div className="row between"><span>{lesson.topic} · {lesson.level}</span><BookmarkButton id={id} /></div>
    <h2>{lesson.title}</h2>
    <div className="media-audio-cover">{lesson.image ? <ContentPhoto image={lesson.image} /> : <Headphones size={70} />}<p>{lesson.duration}</p></div>
    <p className="phone-intro">{lesson.description}</p>
    <div className="row between"><h3>Bản chép lời</h3><button className="icon-button" aria-label={translation ? "Ẩn dịch transcript" : "Hiện dịch transcript"} aria-pressed={translation} onClick={() => { setTranslation(!translation); setOverrides({}); }}><Languages /></button></div>
    <p className="phone-intro">Chạm một từ hoặc chọn cụm từ để tra nghĩa. Dùng nút Nghe câu để phát lại đoạn.</p>
    <label className="checkbox transcript-follow"><input type="checkbox" checked={follow} onChange={e => setFollow(e.target.checked)} />Theo đoạn đang phát</label>
    <div className="phone-transcript">{segments.map((segment, i) => {
      const translated = overrides[i] ?? translation;
      return <section className={active === i ? "active" : ""} aria-current={active === i ? "true" : undefined} key={i}>
        <small>{Math.floor(segment.start / 60)}:{String(Math.floor(segment.start % 60)).padStart(2, "0")}</small>
        <p className="media-transcript-text" lang="en"><TextLookup text={segment.en} onLookup={onLookup} context={context(segment)} /></p>
        {translated && <p className="translation" lang="vi">{segment.vi}</p>}
        <div className="row">
          <button className="text-button" onClick={() => window.dispatchEvent(new CustomEvent("englishflow-media-seek", { detail: { id, start: segment.start, end: segment.end } }))}><Volume2 size={17} />Nghe câu</button>
          <button className="text-button" aria-pressed={translated} onClick={() => setOverrides({ ...overrides, [i]: !translated })}><Languages size={17} />{translated ? "Ẩn dịch" : "Dịch"}</button>
        </div>
      </section>;
    })}</div>
    {!!targets.length && <details className="media-targets">
      <summary>Từ vựng trong bài ({targets.length})</summary>
      <fieldset><legend>Chọn nghĩa muốn lưu</legend>{targets.map(word => <label className="checkbox" key={word.id}>
        <input type="checkbox" checked={chosen.includes(word.id)} onChange={e => setChosen(e.target.checked ? [...chosen, word.id] : chosen.filter(id => id !== word.id))} />
        <span><strong lang="en">{word.term}</strong> · {word.pos} · {word.meaning}</span>
      </label>)}</fieldset>
      <label className="field">Bộ từ<select value={folder} onChange={e => setFolder(e.target.value)}>{state.collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <button className="button" disabled={!chosen.length || !folder} onClick={saveTargets}>Lưu mục đã chọn</button>
    </details>}
    <button className="pack-action" onClick={() => navigate("exercises", id + ":easy")}><Check />Nghe và điền từ<ChevronRight /></button>
    <button className="pack-action" onClick={() => navigate("speaking", id)}><Headphones />Shadowing<ChevronRight /></button>
    {!!lesson.questions.length && <>
      {lastQuiz && <p>Lần gần nhất: {lastQuiz.score}/{lastQuiz.total} câu đúng</p>}
      <button className="button full" aria-expanded={quiz} onClick={() => setQuiz(!quiz)}>{quiz ? "Đóng câu hỏi" : "Kiểm tra nghe hiểu"}</button>
      {quiz && <Quiz questions={lesson.questions} target={id} kind="listening" />}
    </>}
    <ContentCredits ids={lesson.credits} />
    <AudioDock src={lesson.src} lessonId={id} onTime={setTime} />
  </div>;
}
