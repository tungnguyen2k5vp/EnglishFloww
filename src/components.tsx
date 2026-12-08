import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  Headphones,
  Leaf,
  Play,
  Plus,
  Search,
  Volume2,
  X,
} from "lucide-react";
import { vocabWords as allWords } from "./vocabulary-library";
import { removeMember, saveWord, senseKey, wordIndex } from "./vocabulary-library";
import { event, normalize, questionAnswer } from "./domain";
import { useStore } from "./store";
import type { LookupHandler, Question, SenseImage, StudyEvent, Word, WordContext } from "./model";
import { lookupDictionary } from "./dictionary-service";
import { device } from "./native";
import { ContentPhoto, WordPhotoEditor } from "./ContentPhoto";
import { englishFormCandidates } from "./english-morphology";
import "./content.css";
export { allWords };
export function useTranscriptFollow(active: number, selector: string) {
  const [follow,setFollow]=useState(false), manualUntil=useRef(0);
  useEffect(()=>{if(!follow)return;const pause=()=>{manualUntil.current=Date.now()+8000;};window.addEventListener("wheel",pause,{passive:true});window.addEventListener("touchmove",pause,{passive:true});return()=>{window.removeEventListener("wheel",pause);window.removeEventListener("touchmove",pause);};},[follow]);
  useEffect(()=>{if(follow&&Date.now()>=manualUntil.current)document.querySelector(selector)?.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});},[active,follow,selector]);
  return [follow,setFollow] as const;
}
export function MediaRepeat({ mediaRef, source, time, onEnable }: { mediaRef: RefObject<HTMLMediaElement | null>; source: string; time: number; onEnable?: () => void }) {
  const [a, setA] = useState<number | null>(null), [b, setB] = useState<number | null>(null), [enabled, setEnabled] = useState(false), [ready, setReady] = useState(false);
  const { notice } = useStore();
  useEffect(() => { setA(null); setB(null); setEnabled(false); setReady(false); }, [source]);
  useEffect(() => {
    const el = mediaRef.current;
    if (!el) return;
    // ponytail: timeupdate bounds repetition to the browser's media clock; use frame callbacks for frame-accurate video drills.
    const repeat = () => { if (enabled && a !== null && b !== null && (el.currentTime >= b || el.currentTime < a)) el.currentTime = a; };
    const ended = () => { if (enabled && a !== null && b !== null) { el.currentTime = a; void el.play().catch(() => notice("Chạm Phát để lặp đoạn A–B.")); } };
    const stop = () => setEnabled(false);
    const metadata = () => setReady(Number.isFinite(el.duration));
    metadata(); el.addEventListener("loadedmetadata", metadata);
    el.addEventListener("timeupdate", repeat); el.addEventListener("ended", ended); el.addEventListener("englishflow-one-shot", stop);
    return () => { el.removeEventListener("loadedmetadata", metadata); el.removeEventListener("timeupdate", repeat); el.removeEventListener("ended", ended); el.removeEventListener("englishflow-one-shot", stop); };
  }, [a, b, enabled, mediaRef, source, notice]);
  const stamp = (n: number) => Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
  return <div className="media-repeat" role="group" aria-label="Lặp đoạn A–B">
    <button className="text-button" disabled={!ready} onClick={() => { setA(mediaRef.current?.currentTime ?? 0); setB(null); setEnabled(false); }}>{a === null ? "Đặt A" : "A " + stamp(a)}</button>
    <button className="text-button" disabled={a === null || time < a + .5} onClick={() => { const at=mediaRef.current?.currentTime??time;if(a!==null&&at>=a+.5){setB(at);setEnabled(false);} }}>{b === null ? "Đặt B" : "B " + stamp(b)}</button>
    <button className="text-button" disabled={a === null || b === null} aria-pressed={enabled} onClick={() => { const el = mediaRef.current; if (!enabled && el && a !== null && b !== null) { onEnable?.(); el.loop = false; if (el.currentTime < a || el.currentTime >= b) el.currentTime = a; void el.play().catch(() => notice("Chạm Phát để lặp đoạn A–B.")); } setEnabled(!enabled); }}>Lặp A–B</button>
    {a !== null && <button className="text-button" aria-label="Xóa mốc lặp A–B" onClick={() => { setA(null); setB(null); setEnabled(false); }}>Xóa</button>}
  </div>;
}
export function Scene({
  kind = "garden",
  className = "",
}: {
  kind?: string;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={`scene scene-${kind} ${className}`}>
      <div className="scene-sun" />
      <div className="scene-hill hill-back" />
      <div className="scene-hill hill-front" />
      <div className="scene-path" />
      <div className="scene-plant plant-one">
        <i />
        <i />
        <i />
      </div>
      <div className="scene-plant plant-two">
        <i />
        <i />
        <i />
      </div>
      <div className="scene-window" />
      <div className="scene-book" />
      <div className="scene-cup" />
    </div>
  );
}
export function Empty({
  title = "Chưa có nội dung",
  children,
}: {
  title?: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <Leaf size={30} />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder = "Tìm kiếm…",
  label = "Tìm kiếm",
}: {
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
  label?: string;
}) {
  return (
    <label className="searchbox">
      <Search size={18} />
      <input
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {value && (
        <button aria-label="Xóa tìm kiếm" onClick={() => onChange("")}>
          <X size={16} />
        </button>
      )}
    </label>
  );
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}
export function BookmarkButton({ id }: { id: string }) {
  const { state, update } = useStore();
  const saved = state.bookmarks.includes(id);
  return (
    <button
      className={`icon-button bookmark ${saved ? "selected" : ""}`}
      aria-label={saved ? "Bỏ đánh dấu" : "Đánh dấu bài học"}
      aria-pressed={saved}
      onClick={() =>
        update((s) => ({
          ...s,
          bookmarks: saved
            ? s.bookmarks.filter((x) => x !== id)
            : [...s.bookmarks, id],
        }))
      }
    >
      <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
export function TextLookup({
  text,
  onLookup,
  context,
}: {
  text: string;
  onLookup: LookupHandler;
  context?: WordContext;
}) {
  const root=useRef<HTMLSpanElement>(null), [phrase,setPhrase]=useState("");
  const {state}=useStore(),index=wordIndex(state),savedTerms=new Set(Object.keys(state.saved).map(id=>normalize(index.get(id)?.term??"")));
  useEffect(()=>{const selected=()=>{const selection=window.getSelection(), value=selection?.toString().trim()??"";setPhrase(root.current?.contains(selection?.anchorNode??null)&&value.length<=100&&/\s/.test(value)?value:"");};document.addEventListener("selectionchange",selected);return()=>document.removeEventListener("selectionchange",selected);},[]);
  return (
    <span ref={root} className="lookup-text">
      {text.split(/([\p{L}]+(?:['’-][\p{L}]+)*)/u).map((token, i) =>
        /^[\p{L}]+(?:['’-][\p{L}]+)*$/u.test(token) ? (
          <button key={i} className={"word-link"+(savedTerms.has(normalize(token))?" is-saved":"")} onClick={() => onLookup(token,context)}>
            {token}
          </button>
        ) : (
          token
        ),
      )}
      {phrase&&<button className="phrase-lookup text-button" onPointerDown={e=>e.preventDefault()} onClick={()=>onLookup(phrase,context)}>Tra cụm “{phrase}”</button>}
    </span>
  );
}
export function stopSpeech() {
  device()?.stopAudio();
  window.speechSynthesis?.cancel();
}
export function speak(text: string, onError: (s: string) => void, accent: "en-US" | "en-GB" = "en-US") {
  if (!text.trim() || text.length > 2000) return;
  if (device()) {
    if (!(device()!.speakAccent ? device()!.speakAccent!(text, accent) : device()!.speak(text)))
      onError("Giọng đọc tiếng Anh chưa sẵn sàng. Hãy cài gói giọng đọc trong cài đặt Android rồi thử lại.");
    return;
  }
  if (!("speechSynthesis" in window)) {
    onError(
      "Trình duyệt này không hỗ trợ giọng đọc. Bạn vẫn có thể học qua IPA và ví dụ.",
    );
    return;
  }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = accent;
  const voices = speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().replace("_", "-") === accent.toLowerCase() && v.localService);
  if (!voices.length) { onError("Chưa có giọng " + (accent === "en-GB" ? "UK" : "US") + " ngoại tuyến. Hãy cài giọng tiếng Anh trên thiết bị rồi thử lại."); return; }
  utterance.voice = voices[0];
  utterance.rate = 0.85;
  utterance.onerror = (e) => {
    if (e.error !== "interrupted" && e.error !== "canceled")
      onError(
        "Giọng đọc không khả dụng trên thiết bị này. Hãy kiểm tra gói giọng tiếng Anh.",
      );
  };
  speechSynthesis.speak(utterance);
}
window.addEventListener("hashchange", stopSpeech);
document.addEventListener("visibilitychange", () => { if (document.hidden) stopSpeech(); });
export function WordPronunciation({ word }: { word: Word }) {
  const { notice } = useStore();
  const pronunciations = word.pronunciations?.length ? word.pronunciations : word.ipa ? [{ ipa: word.ipa, region: "" }] : [];
  return <div className="word-pronunciation"><div>{pronunciations.map((p, i) => <small key={i}>{p.region && p.region + " "}{p.ipa}</small>)}</div><div className="row">{(["en-GB", "en-US"] as const).map(accent => <button type="button" className="text-button" key={accent} aria-label={"Nghe " + (accent === "en-GB" ? "UK" : "US")} onClick={() => speak(word.term, notice, accent)}><Volume2 size={18} />{accent === "en-GB" ? "UK" : "US"}</button>)}</div></div>;
}
export function DictionaryEntry({ word: incoming, initialCollectionId, context }: { word: Word; initialCollectionId?: string; context?: WordContext }) {
  const { state, update, notice } = useStore();
  const word = wordIndex(state).get(incoming.id) ?? state.customWords.find(w => senseKey(w) === senseKey(incoming)) ?? incoming;
  const saved = state.saved[word.id];
  const [image,setImage]=useState(word.image);
  const [folderName,setFolderName]=useState<string|null>(null);
  const language=state.dictionary?.language??state.profile.nativeLanguage??"vi";
  function changeImage(next:SenseImage) {
    setImage(next);
    if(wordIndex(state).has(word.id)) update(s=>({...s,wordEdits:{...s.wordEdits,[word.id]:{meaning:word.meaning,example:word.example,ipa:word.ipa,pos:word.pos,...s.wordEdits?.[word.id],image:next}}}));
  }
  const [collection, setCollection] = useState(
    state.collections.find(c => c.id === initialCollectionId)?.id || saved?.collectionId || state.collections[0].id,
  );
  const member = !!saved && state.collections.find(c => c.id === collection)?.wordIds.includes(word.id);
  return (
    <div className="dictionary-entry">
      <div className="row between">
        <div>
          <h2>{word.term}</h2>
          <span className="muted">
            {word.ipa} · {word.pos}
          </span>
        </div>
        <button
          className="sound-button"
          aria-label={`Phát âm ${word.term}`}
          onClick={() => speak(word.term, notice, state.dictionary?.accent)}
        >
          <Volume2 size={23} />
        </button>
      </div>
      <div className="definition">
        {!word.source && <Badge>{word.level}</Badge>}
        <h3 lang={language === "en"&&word.definition ? "en" : "vi"}>{language === "en"&&word.definition ? word.definition : word.meaning}</h3>
        {word.definition&&<p lang={language === "en"?"vi":"en"}>{language === "en"?word.meaning:word.definition}</p>}
        <p>“{word.example}”</p>
        {word.exampleVi&&<p className="translation">{word.exampleVi}</p>}
        {!!word.collocations?.length&&<p className="word-collocations">{word.collocations.join(" · ")}</p>}
        <WordPronunciation word={word} />
        <small>Phát âm: giọng TTS tiếng Anh trên thiết bị.{word.ipaSource&&(/^https:\/\//iu.test(word.ipaSource)?<> <a href={word.ipaSource} target="_blank" rel="noreferrer">Nguồn IPA</a></>:<> Nguồn IPA: {word.ipaSource}</>)}</small>
        {word.lemma && <p>Dạng của {word.lemma} · chọn nghĩa theo ngữ cảnh.</p>}
        {word.source && <small>{word.source} · IPA theo mục từ; ví dụ từ nguồn có nội dung được tạo tự động. <a href="/dictionary/attribution.html" target="_blank" rel="noreferrer">Nguồn dữ liệu</a></small>}
      </div>
      <WordPhotoEditor word={{...word,image}} onChange={changeImage}/>
      {context&&<blockquote className="saved-context"><strong>Từ {context.title}</strong><p lang="en">{context.en}</p>{context.vi&&<p className="translation">{context.vi}</p>}</blockquote>}
      {!context&&saved?.contexts?.map((c,i)=><blockquote className="saved-context" key={i}><strong>{c.title}</strong><p>{c.en}</p>{c.vi&&<p className="translation">{c.vi}</p>}</blockquote>)}
      <label className="field">
        Bộ từ vựng
        <select
          value={collection}
          onChange={(e) => setCollection(e.target.value)}
        >
          {state.collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {folderName===null?<button className="text-button" onClick={()=>setFolderName("")}><Plus size={17}/>Tạo bộ từ mới</button>:<form onSubmit={e=>{e.preventDefault();const name=folderName.trim();if(!name||state.collections.some(c=>normalize(c.name)===normalize(name))){notice("Nhập tên bộ từ mới chưa được dùng.");return;}const id="folder-"+crypto.randomUUID();if(update(s=>({...s,collections:[...s.collections,{id,name,description:"Bộ từ của bạn",level:s.profile.level,topic:"Cá nhân",wordIds:[]}]}))){setCollection(id);setFolderName(null);}}}><label className="field">Tên bộ từ mới<input autoFocus required maxLength={80} value={folderName} onChange={e=>setFolderName(e.target.value)}/></label><div className="row"><button className="button secondary">Tạo bộ từ</button><button type="button" className="text-button" onClick={()=>setFolderName(null)}>Hủy</button></div></form>}
      <button
        className={saved ? "button secondary full" : "button full"}
        onClick={() => {
          if (
            update(s => member ? removeMember(s,collection,word.id) : saveWord(s,{...word,image},collection,context))
          )
            notice(
              member
                ? "Đã bỏ từ khỏi bộ đã chọn."
                : "Đã lưu nghĩa và ngữ cảnh. Từ nằm trong phần Chưa học.",
            );
        }}
      >
        {member ? (
          <>
            <Check size={17} /> Đã lưu · Bỏ lưu
          </>
        ) : (
          <>
            <Plus size={17} /> Lưu từ để ôn tập
          </>
        )}
      </button>
      {saved && (
        <label className="field note-field">
          Ghi chú cá nhân
          <textarea
            maxLength={2000}
            value={saved.note}
            onChange={(e) =>
              update((s) => ({
                ...s,
                saved: {
                  ...s.saved,
                  [word.id]: { ...s.saved[word.id], note: e.target.value },
                },
              }))
            }
            placeholder="Viết một câu của riêng bạn…"
          />
        </label>
      )}
    </div>
  );
}
export function LookupDialog({
  term,
  onClose,
  onLookup,
  initialCollectionId,
  context,
}: {
  term: string;
  onClose: () => void;
  onLookup: LookupHandler;
  initialCollectionId?: string;
  context?: WordContext;
}) {
  const { state,update,notice } = useStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState(term);
  const all=allWords(state), exact=all.find(w=>w.id===term);
  const keys=new Set([normalize(term),...englishFormCandidates(normalize(term)).map(f=>f.lemma)]);
  const local=exact?[exact]:all.filter(w=>keys.has(normalize(w.term))).sort((a,b)=>Number(!!b.image)-Number(!!a.image));
  const [found, setFound] = useState<Word[]>([]), [loading, setLoading] = useState(false), [lookupError, setLookupError] = useState("");
  const [sense, setSense] = useState("");
  const [retry, setRetry] = useState(0);
  const [showSettings,setShowSettings]=useState(false);
  const settings=state.dictionary??{language:state.profile.nativeLanguage??"vi",autoSpeak:false,accent:"en-US"} as const;
  const lastSpoken=useRef("");
  const choices=[...new Map([...local,...found].map(w=>[w.id,w])).values()];
  const entry = choices.find(w=>w.id===sense)??choices[0];
  useEffect(() => {
    let active = true;
    setFound([]); setSense(""); setLookupError(""); setLoading(!local.length);
    if (!exact) lookupDictionary(term).then(rows => { if (active) setFound(rows); }).catch(() => { if (active&&!local.length) setLookupError("Không mở được từ điển. Hãy thử lại."); }).finally(() => { if (active) setLoading(false); });
    else setLoading(false);
    return () => { active = false; stopSpeech(); };
  }, [term, exact?.id, retry]);
  useEffect(() => {
    dialog.current?.showModal();
    return () => dialog.current?.close();
  }, []);
  useEffect(() => setQuery(term), [term]);
  useEffect(()=>{if(!settings.autoSpeak||!entry||lastSpoken.current===entry.term)return;lastSpoken.current=entry.term;speak(entry.term,notice,settings.accent);},[entry?.term,settings.autoSpeak,settings.accent]);
  return (
    <dialog
      ref={dialog}
      className="lookup-dialog"
      aria-label="Tra từ điển"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        className="dialog-close icon-button"
        aria-label="Đóng từ điển"
        onClick={onClose}
      >
        <X />
      </button>
      <div className="row dictionary-preferences"><button className="chip" aria-pressed={settings.language==="vi"} onClick={()=>update(s=>({...s,dictionary:{...settings,language:"vi"}}))}>VI</button><button className="chip" aria-pressed={settings.language==="en"} onClick={()=>update(s=>({...s,dictionary:{...settings,language:"en"}}))}>EN</button><button className="text-button" aria-expanded={showSettings} onClick={()=>setShowSettings(!showSettings)}>Cài đặt từ điển</button></div>
      {showSettings&&<div className="dictionary-voice-settings"><label className="checkbox"><input type="checkbox" checked={settings.autoSpeak} onChange={e=>update(s=>({...s,dictionary:{...settings,autoSpeak:e.target.checked}}))}/>Tự phát âm khi tra</label><label className="field">Giọng ưu tiên<select value={settings.accent} onChange={e=>update(s=>({...s,dictionary:{...settings,accent:e.target.value as "en-US"|"en-GB"}}))}><option value="en-US">US</option><option value="en-GB">UK</option></select></label></div>}
      {choices.length > 1 && <label className="field">Chọn nghĩa trong ngữ cảnh<select aria-label="Chọn nghĩa từ điển" value={entry?.id} onChange={e => setSense(e.target.value)}>{choices.map(w => <option key={w.id} value={w.id}>{w.term} · {w.pos} · {w.meaning}</option>)}</select></label>}
      {loading ? <p role="status">Đang tra từ…</p> : lookupError ? <p role="alert">{lookupError}<button className="text-button" onClick={() => setRetry(retry + 1)}>Thử lại</button></p> : entry ? (
        <DictionaryEntry key={entry.id} word={entry} initialCollectionId={initialCollectionId} context={context} />
      ) : (
        <Empty title={`Chưa tìm thấy “${term}” trong từ điển`}>
          Kiểm tra chính tả hoặc bổ sung nghĩa trong bộ từ cá nhân.
        </Empty>
      )}
      <form
        className="row lookup-search"
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim()) onLookup(query.trim());
        }}
      >
        <input
          aria-label="Tra từ khác"
          value={query}
          maxLength={100}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="button secondary" type="submit">
          <Search size={18} /> Tra từ
        </button>
      </form>
    </dialog>
  );
}
export function Quiz({
  questions,
  target,
  kind = "practice",
  mode = "choice",
  onFinish,
}: {
  questions: Question[];
  target: string;
  kind?: StudyEvent["kind"];
  mode?: "choice" | "typed" | "gap" | "spelling";
  onFinish?: () => void;
}) {
  const { update, notice } = useStore();
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [mistakes, setMistakes] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const question = questions[index];
  const correct = questionAnswer(question,answer,mode);
  function next() {
    const nextResults = [...results, correct];
    const nextMistakes = correct
      ? mistakes
      : [...mistakes, `${question.prompt} → ${question.answer}`];
    if (index === questions.length - 1) {
      if (
        !update((s) => ({
          ...s,
          events: [
            ...s.events,
            event(kind, target, {
              score: nextResults.filter(Boolean).length,
              total: questions.length,
              mistakes: nextMistakes,
            }),
          ],
        }))
      )
        return;
      setFinished(true);
      onFinish?.();
    } else {
      setIndex(index + 1);
      setAnswer("");
      setChecked(false);
    }
    setResults(nextResults);
    setMistakes(nextMistakes);
  }
  if (finished)
    return (
      <div className="quiz-summary">
        <div className="success-mark">
          <Check size={32} />
        </div>
        <span className="eyebrow">HOÀN THÀNH BÀI TẬP</span>
        <h2>
          {results.filter(Boolean).length} / {questions.length} câu đúng
        </h2>
        <p>Mỗi lần luyện tập là một bước tiến.</p>
        {mistakes.length > 0 && (
          <div className="mistakes">
            <h3>Cùng xem lại</h3>
            {mistakes.map((m, i) => (
              <p key={i}>{m}</p>
            ))}
          </div>
        )}
        <button
          className="button secondary"
          onClick={() => {
            setIndex(0);
            setAnswer("");
            setChecked(false);
            setResults([]);
            setMistakes([]);
            setFinished(false);
          }}
        >
          Luyện tập lại
        </button>
      </div>
    );
  return (
    <div className="quiz-panel">
      <div className="row between">
        <span className="eyebrow">
          LUYỆN TẬP ·{" "}
          {mode === "choice"
            ? "TRẮC NGHIỆM"
            : mode === "gap"
              ? "ĐIỀN TỪ"
              : mode === "spelling"
                ? "CHÍNH TẢ"
                : "GÕ ĐÁP ÁN"}
        </span>
        <span className="muted">
          {index + 1} / {questions.length}
        </span>
      </div>
      <progress value={index} max={questions.length} />
      <h3>{question.prompt}</h3>
      {mode === "spelling" && (
        <button
          className="button secondary"
          onClick={() => speak(question.answer, notice)}
        >
          <Headphones size={18} /> Nghe từ cần viết
        </button>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (answer.trim()) {
            if (checked) next();
            else setChecked(true);
          }
        }}
      >
        {mode === "choice" ? (
          <div className="answers">
            {question.options.map((option, i) => (
              <button
                type="button"
                disabled={checked}
                className={`answer ${answer === option ? "chosen" : ""} ${checked && option === question.answer ? "correct" : ""} ${checked && answer === option && !correct ? "incorrect" : ""}`}
                key={option}
                onClick={() => setAnswer(option)}
              >
                <span>{String.fromCharCode(65 + i)}</span>
                {option}
              </button>
            ))}
          </div>
        ) : (
          <input
            className="typed-answer"
            aria-label="Đáp án của bạn"
            maxLength={2000}
            placeholder="Nhập đáp án bằng tiếng Anh…"
            value={answer}
            disabled={checked}
            onChange={(e) => setAnswer(e.target.value)}
            autoComplete="off"
          />
        )}
        {checked && (
          <div className={`feedback ${correct ? "good" : "bad"}`} role="status">
            <strong>
              {correct ? "Chính xác!" : "Chưa đúng. Cùng thử lại lần sau."}
            </strong>
            <p>Đáp án: {question.answer}</p>
            <p>{question.explanation}</p>
          </div>
        )}
        <button type="submit" disabled={!answer.trim()} className="button">
          {checked
            ? index === questions.length - 1
              ? "Xem kết quả"
              : "Câu tiếp theo"
            : "Kiểm tra"}
          <ArrowRight size={17} />
        </button>
      </form>
    </div>
  );
}
export function LessonCard({
  title,
  subtitle,
  level,
  topic,
  scene,
  meta,
  onOpen,
  id,
  media = false,
  image,
}: {
  title: string;
  subtitle: string;
  level: string;
  topic: string;
  scene: string;
  meta: string;
  onOpen: () => void;
  id: string;
  media?: boolean;
  image?: SenseImage;
}) {
  return (
    <article className="lesson-card">
      <div className="card-art">
        <button
          className="art-open"
          tabIndex={-1}
          aria-label={`Mở ${title}`}
          onClick={onOpen}
        >
          {image?<ContentPhoto image={image}/>:<Scene kind={scene} />}
          {media && (
            <span className="play-bubble">
              <Play size={23} fill="currentColor" />
            </span>
          )}
        </button>
        <BookmarkButton id={id} />
        <span className="art-label">{level}</span>
      </div>
      <div className="card-body">
        <div className="row between">
          <span className="eyebrow">{topic}</span>
          <span className="small muted">{meta}</span>
        </div>
        <h3>
          <button className="title-link" onClick={onOpen}>
            {title}
          </button>
        </h3>
        <p>{subtitle}</p>
      </div>
    </article>
  );
}
