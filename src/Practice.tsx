import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  PencilLine,
  Sparkles,
} from "lucide-react";
import { grammarLessons } from "./data";
import { curatedWords } from "./curated-content";
import { seeded, shuffle, vocabularyPracticeQuestion } from "./vocabulary-questions";
import {
  Badge,
  Empty,
  Quiz,
  SearchBox,
  TextLookup,
  allWords,
} from "./components";
import { useStore } from "./store";
import { weakGrammarIds } from "./domain";
import { libraryPacks } from "./open-content-data";

export function Practice({
  onLookup,
  activeId,
  onOpen,
  initialMode,
}: {
  onLookup: (s: string) => void;
  activeId: string | null;
  onOpen: (id: string | null) => void;
  initialMode?: "choice" | "gap" | "typed" | "spelling";
}) {
  const { state } = useStore();
  const [tab, setTab] = useState<"grammar" | "words">(initialMode ? "words" : "grammar");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [level, setLevel] = useState("all");
  const [onlyWeak,setOnlyWeak]=useState(false), weak=weakGrammarIds(state);
  const [mode, setMode] = useState<"choice" | "gap" | "typed" | "spelling">(
    initialMode ?? "choice",
  );
  const [started, setStarted] = useState(false);
  const [source, setSource] = useState("curated"), [wordTopic, setWordTopic] = useState("all"), [wordLevel, setWordLevel] = useState("all"), [round, setRound] = useState(0);
  const lesson = grammarLessons.find((l) => l.id === activeId);
  const dictionary = allWords(state);
  const saved = dictionary.filter((w) => state.saved[w.id]);
  const examIds=new Set(libraryPacks.filter(p=>p.exam===source&&(!wordLevel||wordLevel==="all"||p.level===wordLevel)).flatMap(p=>p.wordIds));
  const practiceBank=source==="saved"?saved:source==="TOEIC"||source==="IELTS"?dictionary.filter(w=>examIds.has(w.id)):curatedWords;
  const pool = practiceBank.filter(w => (wordTopic === "all" || w.topic === wordTopic) && (source==="TOEIC"||source==="IELTS"||wordLevel === "all" || w.level === wordLevel));
  const practiceWords = shuffle(pool, seeded(round)).slice(0, 10);
  const questions = practiceWords.map(w => vocabularyPracticeQuestion(state, w, mode));
  if (lesson)
    return (
      <>
        <button
          className="text-button back-button"
          onClick={() => onOpen(null)}
        >
          <ArrowLeft size={17} /> Các chủ điểm ngữ pháp
        </button>
        <div className="grammar-detail">
          <Badge>{lesson.level}</Badge>
          <span className="eyebrow"> {lesson.category}</span>
          <h1>{lesson.title}</h1>
          <div className="panel grammar-explanation">
            <h3>Hiểu cách dùng</h3>
            <p>{lesson.explanation}</p>
            <div className="formula">{lesson.formula}</div>
            <h3>Ví dụ</h3>
            {lesson.examples.map((ex) => (
              <p key={ex} className="example">
                <TextLookup text={ex} onLookup={onLookup} />
              </p>
            ))}
            {lesson.commonErrors?.length ? <><h3>Lỗi thường gặp</h3><ul className="grammar-mistakes">{lesson.commonErrors.map((error,i)=><li key={i}><p><del>{error.incorrect}</del> → <strong>{error.correct}</strong></p><p>{error.why}</p></li>)}</ul></> : null}
            {lesson.comparison&&<><h3>Phân biệt cách dùng</h3><p>{lesson.comparison}</p></>}
            {!!lesson.prerequisites?.length&&<><h3>Ôn kiến thức trước</h3><div className="grammar-prerequisites">{lesson.prerequisites.map(id=><button className="text-button" key={id} onClick={()=>onOpen(id)}>{grammarLessons.find(l=>l.id===id)?.title}</button>)}</div></>}
          </div>
          <Quiz
            key={lesson.id}
            questions={lesson.questions}
            target={lesson.id}
            kind="grammar"
          />
        </div>
      </>
    );
  const filtered = grammarLessons.filter(
    (l) =>
      (l.title + " " + l.explanation)
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (category === "all" || l.category === category) &&
      (level === "all" || l.level === level) && (!onlyWeak||weak.has(l.id)),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>
            Luyện tập mỗi ngày<span className="heading-dot">.</span>
          </h1>
          <p>Từ kiến thức nhỏ đến những câu nói tự tin.</p>
        </div>
        <span className="library-stamp">
          <PencilLine size={28} />
        </span>
      </div>
      <div className="tabs">
        <button
          className={tab === "grammar" ? "active" : ""}
          onClick={() => setTab("grammar")}
        >
          <BookOpen size={18} /> Ngữ pháp
        </button>
        <button
          className={tab === "words" ? "active" : ""}
          onClick={() => setTab("words")}
        >
          <Sparkles size={18} /> Luyện từ vựng
        </button>
      </div>
      {tab === "grammar" ? (
        <>
          <div className="filterbar">
            <SearchBox
              value={query}
              onChange={setQuery}
              placeholder="Tìm chủ điểm ngữ pháp…"
            />
            <select
              aria-label="Trình độ ngữ pháp"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            >
              <option value="all">Mọi trình độ</option>
              <option>A1</option><option>A2</option>
              <option>B1</option>
              <option>B2</option>
            </select>
            <select
              aria-label="Nhóm ngữ pháp"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">Mọi chủ điểm</option>
              {[...new Set(grammarLessons.map((l) => l.category))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <label className="checkbox transcript-follow"><input type="checkbox" checked={onlyWeak} onChange={e=>setOnlyWeak(e.target.checked)}/>Chỉ bài cần củng cố ({weak.size})</label>
          <div className="grammar-grid">
            {filtered.map((l, i) => {
              const done = state.events.some(
                (e) => e.kind === "grammar" && e.target === l.id,
              );
              return (
                <button
                  key={l.id}
                  className="panel grammar-card"
                  onClick={() => onOpen(l.id)}
                >
                  <div className="row between">
                    <span className="grammar-number">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <Badge>{l.level}</Badge>
                  </div>
                  <span className="eyebrow">{l.category}</span>
                  <h3>{l.title}</h3>
                  <p>{l.examples[0]}</p>
                  <span className="text-button">
                    {done ? (
                      <>
                        <Check size={16} /> Đã luyện tập
                      </>
                    ) : (
                      <>
                        {l.questions.length} câu hỏi
                        <ArrowRight size={16} />
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          {!filtered.length && (
            <Empty title="Không tìm thấy chủ điểm">
              Hãy thử một bộ lọc khác. <button className="text-button" onClick={()=>{setQuery("");setCategory("all");setLevel("all");setOnlyWeak(false);}}>Xóa bộ lọc</button>
            </Empty>
          )}
        </>
      ) : (
        <>
          <div className="panel practice-intro">
            <h2>Nhớ từ theo cách của bạn</h2>
            <p>
              {pool.length} từ phù hợp · Mỗi lượt tối đa 10 từ. Luyện tập không thay đổi lịch ôn.
            </p>
            <div className="filterbar">
              <label className="field">Nguồn từ<select aria-label="Nguồn từ luyện tập" value={source} onChange={e => { setSource(e.target.value); setWordTopic("all"); setStarted(false); }}><option value="curated">Kho từ biên tập</option><option value="TOEIC">TOEIC</option><option value="IELTS">IELTS</option><option value="saved">Từ đã lưu ({saved.length})</option></select></label>
              <label className="field">Chủ đề<select aria-label="Chủ đề từ luyện tập" value={wordTopic} onChange={e => { setWordTopic(e.target.value); setStarted(false); }}><option value="all">Mọi chủ đề</option>{[...new Set(practiceBank.map(w => w.topic))].sort((a,b)=>a.localeCompare(b,"vi")).map(t=><option key={t}>{t}</option>)}</select></label>
              <label className="field">Trình độ<select aria-label="Trình độ từ luyện tập" value={wordLevel} onChange={e => { setWordLevel(e.target.value); setStarted(false); }}><option value="all">Mọi trình độ</option>{["A1","A2","B1","B2"].map(l=><option key={l}>{l}</option>)}</select></label>
            </div>
            <div className="chips">
              {(
                [
                  { id: "choice", name: "Trắc nghiệm" },
                  { id: "gap", name: "Điền từ" },
                  { id: "typed", name: "Gõ từ" },
                  { id: "spelling", name: "Chính tả" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  className={mode === m.id ? "active" : ""}
                  onClick={() => {
                    setMode(m.id);
                    setStarted(false);
                  }}
                >
                  {m.name}
                </button>
              ))}
            </div>
            {!pool.length && <p role="status">Chưa có từ phù hợp. Hãy chọn chủ đề khác hoặc lưu từ vào thư viện.</p>}
            <button className="button" disabled={!pool.length} onClick={() => { setRound(Date.now() >>> 0); setStarted(true); }}>
              {started ? "Lượt từ khác" : "Bắt đầu"} <ArrowRight size={17} />
            </button>
          </div>
          {started && (
            <Quiz
              key={mode + round}
              questions={questions}
              mode={mode}
              target={`vocabulary:${mode}`}
            />
          )}
        </>
      )}
    </>
  );
}
