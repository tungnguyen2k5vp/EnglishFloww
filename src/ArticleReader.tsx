import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, Download, Highlighter, Languages, NotebookPen, Search, Settings2, Share2, Volume2 } from "lucide-react";
import { articles, mediaLessons } from "./data";
import { BookmarkButton, Empty, Quiz, Scene, speak, TextLookup } from "./components";
import { ContentCredits, contentNotice } from "./ContentCredits";
import { ContentPhoto } from "./ContentPhoto";
import { AudioDock, Sheet } from "./MobileDetails";
import { download, useStore } from "./store";
import { saveWord, wordIndex } from "./vocabulary-library";
import type { Navigate } from "./MobileApp";
import type { AppState, Article, LookupHandler, WordContext } from "./model";
import "./article-reader.css";

type Props = { id: string; navigate: Navigate; onLookup: LookupHandler };
type Settings = NonNullable<AppState["reader"]>;
type Annotation = NonNullable<AppState["annotations"]>[string][number];
const noAnnotations: Annotation[] = [];
const defaults: Settings = { size: 17, line: 1.8, spacing: 0, font: "sans", theme: "app" };
const ranges = [
  { key: "size", label: "Cỡ chữ", min: 14, max: 32, step: 1 },
  { key: "line", label: "Giãn dòng", min: 1.2, max: 2.5, step: 0.1 },
  { key: "spacing", label: "Giãn chữ", min: 0, max: 3, step: 0.25 },
] as const;

export function ArticleReader({ id, navigate, onLookup }: Props) {
  const article = articles.find(item => item.id === id);
  return article ? <Reader key={id} article={article} navigate={navigate} onLookup={onLookup} /> : <Empty title="Không tìm thấy bài đọc"><button className="button" onClick={() => navigate("reading")}>Về thư viện</button></Empty>;
}

function Reader({ article, navigate, onLookup }: { article: Article; navigate: Navigate; onLookup: LookupHandler }) {
  const { state, update, notice } = useStore();
  const { id, paragraphs } = article;
  const [translation, setTranslation] = useState(false);
  const [translationOverrides, setTranslationOverrides] = useState<Record<number, boolean>>({});
  const [settings, setSettings] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const [match, setMatch] = useState(-1);
  const [quiz, setQuiz] = useState(false);
  const [note, setNote] = useState<Annotation | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [folder, setFolder] = useState(state.collections[0]?.id ?? "");
  const [selection, setSelection] = useState<{ position: number; quote: string } | null>(null);
  const sections = useRef<(HTMLElement | null)[]>([]);
  const prose = useRef<(HTMLDivElement | null)[]>([]);
  const initial = useRef(state.reading[id]);
  const savedPosition = useRef(initial.current);
  const pendingPosition = useRef<number>();
  const updateRef = useRef(update);
  updateRef.current = update;
  const preferences = state.reader ?? defaults;
  const annotations = state.annotations?.[id] ?? noAnnotations;
  const mediaId = id.replace("reading-", "listening-");
  const audio = mediaId !== id ? mediaLessons.find(item => item.id === mediaId && item.type === "audio" && item.src) : undefined;
  const credits = [...new Set([...(article.credits ?? []), ...(audio?.credits ?? [])])];
  const matches = query.trim() ? paragraphs.flatMap((p, i) => p.en.toLowerCase().includes(query.trim().toLowerCase()) ? [i] : []) : [];
  const related = articles.filter(item => item.id !== id && item.topic === article.topic).slice(0, 3);
  const lastQuiz = state.events.filter(e => e.kind === "reading" && e.target === id && e.total !== undefined).at(-1);
  const index = wordIndex(state);
  const targets = (article.targetWordIds ?? []).flatMap(wordId => {
    const word = index.get(wordId);
    return word ? [word] : [];
  });
  const context = (position: number): WordContext => ({ kind: "article", id, title: article.title, ...paragraphs[position], position });

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (initial.current !== undefined && initial.current > 0 && window.scrollY === 0) {
        sections.current[initial.current]?.scrollIntoView({ block: "start" });
      }
    });
    let pending: number | undefined;
    const persist = () => {
      const next = pendingPosition.current;
      if (next === undefined || next === savedPosition.current) return;
      if (updateRef.current(s => ({ ...s, reading: { ...s.reading, [id]: next } }))) savedPosition.current = next;
    };
    const onScroll = () => {
      const line = Math.min(250, window.innerHeight / 3);
      let current = sections.current.length - 1;
      while (current >= 0 && (sections.current[current]?.getBoundingClientRect().top ?? Infinity) > line) current--;
      if (current < 0) return;
      pendingPosition.current = current;
      window.clearTimeout(pending);
      pending = window.setTimeout(persist, 250);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(pending);
      window.removeEventListener("scroll", onScroll);
      persist();
    };
  }, [id]);

  useEffect(() => {
    const onSelection = () => {
      const active = window.getSelection();
      const quote = active?.toString().trim() ?? "";
      const position = quote && quote.length <= 1000 ? prose.current.findIndex(node => node?.contains(active?.anchorNode ?? null) && node.contains(active?.focusNode ?? null)) : -1;
      setSelection(position >= 0 && paragraphs[position].en.includes(quote) ? { position, quote } : null);
    };
    document.addEventListener("selectionchange", onSelection);
    return () => document.removeEventListener("selectionchange", onSelection);
  }, [paragraphs]);

  useEffect(() => {
    if (!CSS.highlights || typeof Highlight === "undefined") return;
    const highlights = new Highlight();
    for (const annotation of annotations) {
      const root = prose.current[annotation.position];
      const start = paragraphs[annotation.position]?.en.indexOf(annotation.quote) ?? -1;
      if (!root || !annotation.quote || start < 0) continue;
      const end = start + annotation.quote.length;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const range = new Range();
      let offset = 0;
      let foundStart = false;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const next = offset + (node.textContent?.length ?? 0);
        if (!foundStart && next > start) {
          range.setStart(node, start - offset);
          foundStart = true;
        }
        if (foundStart && next >= end) {
          range.setEnd(node, end - offset);
          highlights.add(range);
          break;
        }
        offset = next;
      }
    }
    CSS.highlights.set("article-annotations", highlights);
    return () => { CSS.highlights.delete("article-annotations"); };
  }, [annotations, paragraphs]);

  const setPreference = (change: Partial<Settings>) => update(s => ({ ...s, reader: { ...defaults, ...s.reader, ...change } }));
  function annotate(entry: Annotation, remove = false) {
    return update(s => {
      const list = (s.annotations?.[id] ?? []).filter(item => item.position !== entry.position || item.quote !== entry.quote);
      if (!remove) {
        if (list.length >= 100) throw Error("Mỗi bài đọc hỗ trợ tối đa 100 ghi chú hoặc đoạn tô sáng.");
        list.push(entry);
      }
      return { ...s, annotations: { ...s.annotations, [id]: list } };
    });
  }

  function quoteAt(position: number) {
    return selection?.position === position ? selection.quote : paragraphs[position].en.slice(0, 1000);
  }

  function saveTargets() {
    const words = targets.filter(word => selected.includes(word.id));
    if (update(s => words.reduce((next, word) => {
      const term = word.term.toLowerCase();
      const position = paragraphs.findIndex(p => p.en.toLowerCase().includes(term));
      return saveWord(next, word, folder, position < 0 ? undefined : context(position));
    }, s))) {
      setSelected([]);
      notice(`Đã lưu ${words.length} mục từ.`);
    }
  }

  return <div className="article-reader" data-audio={!!audio || undefined} data-paper={preferences.theme}>
    <div className="reader-actions">
      <BookmarkButton id={id} />
      <button className="icon-button" aria-label={translation ? "Ẩn bản dịch" : "Hiện bản dịch"} aria-pressed={translation} onClick={() => { setTranslation(!translation); setTranslationOverrides({}); }}><Languages /></button>
      <button className="icon-button" aria-label="Chia sẻ bài đọc" onClick={() => {
        const text = article.title + "\n\n" + paragraphs.map(p => p.en).join("\n\n") + "\n\n" + contentNotice(article.credits);
        if (navigator.share) navigator.share({ title: article.title, text }).catch(() => notice("Chưa chia sẻ bài đọc."));
        else download(id + ".txt", text);
      }}><Share2 /></button>
      <button className="icon-button" aria-label="Tải văn bản bài đọc" onClick={() => download(id + ".txt", article.title + "\n\n" + paragraphs.map(p => p.en + "\n" + p.vi).join("\n\n") + "\n\n" + contentNotice(article.credits))}><Download /></button>
      <button className="icon-button" aria-label="Tìm trong bài" aria-expanded={search} onClick={() => setSearch(!search)}><Search /></button>
      <button className="icon-button" aria-label="Cài đặt trình đọc" onClick={() => setSettings(true)}><Settings2 /></button>
    </div>
    {search && <form className="reader-search" onSubmit={e => {
      e.preventDefault();
      if (!matches.length) return;
      const next = (match + 1) % matches.length;
      setMatch(next);
      sections.current[matches[next]]?.scrollIntoView({ block: "start" });
    }}>
      <label>Tìm từ trong bài<input type="search" value={query} onChange={e => { setQuery(e.target.value); setMatch(-1); }} /></label>
      <button className="button" disabled={!matches.length}>Tìm tiếp</button>
      {query.trim() && <small role="status">{matches.length ? `${match + 1}/${matches.length} đoạn` : "Không tìm thấy từ này."}</small>}
    </form>}
    <div className="reader-hero">{article.image ? <ContentPhoto image={article.image} /> : <Scene kind={article.scene} />}</div>
    <article className="phone-reader">
      <header className="article-reader-heading">
        <h1 lang="en">{article.title}</h1>
        <div className="article-meta"><b>{article.level}</b><span>{article.topic} · {article.minutes} phút đọc</span></div>
        <p className="reader-subtitle">{article.subtitle}</p>
      </header>
      {audio && <div className="article-reader-audio">
        <h2>{audio.audioKind === "synthetic" ? "Nghe bài đọc · Giọng tổng hợp" : "Nghe bài đọc"}</h2>
        <AudioDock src={audio.src} lessonId={audio.id} />
      </div>}
      {paragraphs.map((p, i) => {
        const entries = annotations.filter(a => a.position === i);
        const showTranslation = translationOverrides[i] ?? translation;
        const quote = quoteAt(i);
        const entry = entries.find(a => a.quote === quote);
        return <section className="reading-paragraph" key={i} ref={el => { sections.current[i] = el; }}>
          <div ref={el => { prose.current[i] = el; }}>
            <p className={"english-text" + (entries.some(a => a.quote === p.en) ? " paragraph-highlighted" : "")} lang="en" style={{ fontSize: preferences.size, lineHeight: preferences.line, letterSpacing: preferences.spacing, fontFamily: preferences.font === "serif" ? "Georgia, serif" : undefined }}>
              <TextLookup text={p.en} onLookup={onLookup} context={context(i)} />
            </p>
          </div>
          {showTranslation && <p className="translation" lang="vi">{p.vi}</p>}
          <div className="row paragraph-actions">
            <button className="text-button" aria-pressed={showTranslation} onClick={() => setTranslationOverrides({ ...translationOverrides, [i]: !showTranslation })}><Languages size={17} /> Dịch</button>
            <button className="icon-button" aria-label={`Đọc đoạn ${i + 1} bằng giọng hệ thống`} onClick={() => speak(p.en, notice)}><Volume2 size={18} /></button>
            <button className="icon-button" aria-label="Đánh dấu" title={`Lưu vị trí đoạn ${i + 1}`} aria-pressed={state.reading[id] === i} onClick={() => {
              if (update(s => ({ ...s, reading: { ...s.reading, [id]: i } }))) {
                savedPosition.current = i;
                pendingPosition.current = i;
                notice(`Đã lưu vị trí đoạn ${i + 1}.`);
              }
            }}>{state.reading[id] === i ? <Check size={18} /> : <BookOpen size={18} />}</button>
            <button className="icon-button" aria-label={selection?.position === i ? "Tô sáng phần đã chọn" : `Tô sáng đoạn ${i + 1}`} onPointerDown={e => { if (selection?.position === i) e.preventDefault(); }} onClick={() => {
              if (entry?.note) { setNote(entry); return; }
              annotate({ position: i, quote, note: "" }, Boolean(entry));
            }} aria-pressed={Boolean(entry)}><Highlighter size={18} /></button>
            <button className="icon-button" aria-label={selection?.position === i ? "Ghi chú phần đã chọn" : `Ghi chú đoạn ${i + 1}`} onPointerDown={e => { if (selection?.position === i) e.preventDefault(); }} onClick={() => setNote(entry ?? { position: i, quote, note: "" })}><NotebookPen size={18} /></button>
          </div>
          {!!entries.length && <ul className="reader-annotations">{entries.map(item => <li key={item.quote}>
            {item.quote !== p.en && <mark>{item.quote}</mark>}
            {item.note && <p>{item.note}</p>}
            <button className="text-button" onClick={() => setNote(item)}>{item.note ? "Sửa ghi chú" : "Sửa phần tô sáng"}</button>
          </li>)}</ul>}
        </section>;
      })}
      {!!targets.length && <details className="reader-targets">
        <summary>Từ vựng trong bài ({targets.length})</summary>
        <fieldset><legend>Chọn nghĩa muốn lưu</legend>{targets.map(w => <label key={w.id}>
          <input type="checkbox" checked={selected.includes(w.id)} onChange={e => setSelected(e.target.checked ? [...selected, w.id] : selected.filter(key => key !== w.id))} />
          <span><strong lang="en">{w.term}</strong> · {w.pos} · {w.meaning}</span>
        </label>)}</fieldset>
        <label className="field">Bộ từ<select value={folder} onChange={e => setFolder(e.target.value)}>{state.collections.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <button className="button" disabled={!selected.length || !folder} onClick={saveTargets}>Lưu mục đã chọn</button>
      </details>}
      {!!article.questions.length && <section className="article-reader-quiz">
        <h2>Đọc hiểu</h2>
        <p>{lastQuiz ? `Lần gần nhất: ${lastQuiz.score}/${lastQuiz.total} câu đúng` : `${article.questions.length} câu hỏi`}</p>
        <button className="button" aria-expanded={quiz} onClick={() => setQuiz(!quiz)}>{quiz ? "Ẩn câu hỏi" : lastQuiz ? "Luyện lại" : "Kiểm tra đọc hiểu"}</button>
        {quiz && <Quiz questions={article.questions} target={id} kind="reading" />}
      </section>}
      {!!related.length && <section className="reader-related"><h2>Đọc tiếp</h2>{related.map(item => <button className="text-button" key={item.id} onClick={() => navigate("reading", item.id)}><span lang="en">{item.title}</span><small>{item.level} · {item.minutes} phút</small></button>)}</section>}
    </article>
    <ContentCredits ids={credits} />
    {settings && <Sheet title="Cài đặt trình đọc" onClose={() => setSettings(false)}>
      <label className="reader-setting"><span>Kiểu chữ</span><select value={preferences.font} onChange={e => setPreference({ font: e.target.value === "serif" ? "serif" : "sans" })}><option value="sans">Không chân</option><option value="serif">Có chân</option></select></label>
      <label className="reader-setting"><span>Nền đọc</span><select value={preferences.theme} onChange={e => setPreference({ theme: e.target.value === "dark" ? "dark" : e.target.value === "sepia" ? "sepia" : "app" })}><option value="app">Theo ứng dụng</option><option value="sepia">Giấy ấm</option><option value="dark">Tối</option></select></label>
      {ranges.map(({ key, label, min, max, step }) => <div className="reader-setting" key={key}><span>{label}</span>
        <button className="icon-button" aria-label={"Giảm " + label} disabled={preferences[key] <= min} onClick={() => setPreference({ [key]: Math.max(min, Number((preferences[key] - step).toFixed(2))) })}>−</button>
        <output>{preferences[key]}</output>
        <button className="icon-button" aria-label={"Tăng " + label} disabled={preferences[key] >= max} onClick={() => setPreference({ [key]: Math.min(max, Number((preferences[key] + step).toFixed(2))) })}>+</button>
      </div>)}
    </Sheet>}
    {note && <Sheet title={`Ghi chú đoạn ${note.position + 1}`} onClose={() => setNote(null)}>
      <blockquote lang="en">{note.quote}</blockquote>
      <form onSubmit={e => { e.preventDefault(); if (annotate({ ...note, note: note.note.trim() })) setNote(null); }}>
        <label className="field">Ghi chú<textarea rows={4} maxLength={2000} value={note.note} onChange={e => setNote({ ...note, note: e.target.value })} /></label>
        <div className="row paragraph-actions"><button className="button" type="submit">Lưu ghi chú</button>
          {annotations.some(a => a.position === note.position && a.quote === note.quote) && <button className="text-button" type="button" onClick={() => { if (annotate(note, true)) setNote(null); }}>Xóa</button>}
        </div>
      </form>
    </Sheet>}
  </div>;
}
