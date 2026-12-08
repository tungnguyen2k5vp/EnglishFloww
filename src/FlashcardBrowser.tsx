import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, MoreVertical, Pause, Play, RotateCcw, Settings2, Shuffle, Star, Volume2 } from "lucide-react";
import { ContentPhoto } from "./ContentPhoto";
import { Empty, speak, stopSpeech } from "./components";
import { Sheet } from "./MobileDetails";
import { useStore } from "./store";
import { collectionWords } from "./vocabulary-library";
import type { Navigate } from "./MobileApp";
import type { AppState } from "./model";

type Preferences = NonNullable<AppState["flashcards"]>;
type Checkpoint = Preferences["checkpoints"][string];
const defaults: Preferences = {
  front: "word", image: true, example: true, meaning: true, audioFront: false, audioBack: false,
  flipSeconds: 3, nextSeconds: 4, stars: [], checkpoints: {},
};

export function WordFlashcards(props: { id: string | null; navigate: Navigate }) {
  return <Deck key={props.id} {...props} />;
}

function Deck({ id, navigate }: { id: string | null; navigate: Navigate }) {
  const { state, update, notice } = useStore();
  const preferences = state.flashcards ?? defaults;
  const deckId = id ?? "@all";
  const saved = preferences.checkpoints[deckId];
  const words = new Map(collectionWords(state, id).map(word => [word.id, word]));
  const [starredOnly, setStarredOnly] = useState(false);
  const [panel, setPanel] = useState<"settings" | "card" | null>(null);
  const [playing, setPlaying] = useState(false);
  const stars = new Set(preferences.stars);
  const remembered = (saved?.queue ?? []).filter(key => words.has(key));
  const known = new Set(remembered);
  const order = [...remembered, ...Array.from(words.keys()).filter(key => !known.has(key))];
  const deck = starredOnly ? order.filter(key => stars.has(key)) : order;
  const index = Math.max(0, deck.indexOf(saved?.wordId ?? ""));
  const word = words.get(deck[index]);
  const flipped = saved?.wordId === word?.id && !!saved?.flipped;
  const english = (preferences.front === "word") !== flipped;
  const audio = flipped ? preferences.audioBack : preferences.audioFront;
  const seconds = flipped ? preferences.nextSeconds : preferences.flipSeconds;
  const nextId = deck[index + 1];

  function patch(change: Partial<Preferences>) {
    return update(s => ({ ...s, flashcards: { ...(s.flashcards ?? defaults), ...change } }));
  }

  function remember(wordId: string, face: boolean, queue: string[]) {
    stopSpeech();
    const checkpoint: Checkpoint = { wordId, flipped: face, queue: queue.slice(0, 10000) };
    return update(s => {
      const current = s.flashcards ?? defaults;
      // ponytail: keep the 200 most recently visited decks within the backup limit.
      const checkpoints = Object.fromEntries(Object.entries(current.checkpoints).filter(([key]) => key !== deckId).slice(-199));
      return { ...s, flashcards: { ...current, checkpoints: { ...checkpoints, [deckId]: checkpoint } } };
    });
  }

  function pause() {
    setPlaying(false);
    stopSpeech();
  }

  function open(panel: "settings" | "card") {
    pause();
    setPanel(panel);
  }

  function shuffle() {
    const queue = [...deck];
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    remember(queue[0], false, starredOnly ? [...queue, ...order.filter(key => !stars.has(key))] : queue);
  }

  function star() {
    if (!word) return;
    update(s => {
      const current = s.flashcards ?? defaults;
      const stars = current.stars.includes(word.id) ? current.stars.filter(key => key !== word.id) : [...current.stars, word.id].slice(-10000);
      return { ...s, flashcards: { ...current, stars } };
    });
  }

  useEffect(() => {
    const suspend = () => { if (document.hidden) pause(); };
    document.addEventListener("visibilitychange", suspend);
    return () => { document.removeEventListener("visibilitychange", suspend); stopSpeech(); };
  }, []);

  const term = word?.term;
  const wordId = word?.id;
  useEffect(() => {
    if (term && audio && english && !panel && !document.hidden) speak(term, notice);
  }, [wordId, term, flipped, audio, english, notice]);

  // Keep the timer stable when a star or an unrelated part of the store changes.
  const queueKey = JSON.stringify(order);
  useEffect(() => {
    if (!playing || !wordId || !seconds || document.hidden) return;
    const timer = window.setTimeout(() => {
      if (document.hidden || flipped && !nextId) { pause(); return; }
      if (!remember(flipped ? nextId : wordId, !flipped, JSON.parse(queueKey))) pause();
    }, seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [playing, wordId, flipped, nextId, seconds, queueKey]);

  if (!order.length) return <Empty title="Chưa có thẻ từ"><button className="button" onClick={() => navigate(id ? "collection" : "vocabulary", id ?? undefined, { returnTo: true })}>Về bộ từ vựng</button></Empty>;

  return <section className="word-flashcards" aria-label="Duyệt flashcards">
    <div className="row between flashcards-toolbar">
      <div className="row" aria-label="Lọc thẻ">
        <button className="text-button" aria-pressed={!starredOnly} onClick={() => { pause(); setStarredOnly(false); }}>Tất cả</button>
        <button className="text-button" aria-pressed={starredOnly} onClick={() => { pause(); setStarredOnly(true); }}><Star size={16} /> Có sao ({order.filter(key => stars.has(key)).length})</button>
      </div>
      <button className="icon-button" aria-label="Cài đặt flashcards" onClick={() => open("settings")}><Settings2 size={21} /></button>
    </div>
    {word ? <>
      <div className="row between flashcards-controls">
        <span role="status" aria-label="Tiến độ thẻ">{index + 1} / {deck.length}</span>
        <div className="row">
          <button className="icon-button" disabled={deck.length < 2} aria-label="Trộn thẻ" onClick={shuffle}><Shuffle size={19} /></button>
          <button className="icon-button" aria-label="Đánh dấu sao" aria-pressed={stars.has(word.id)} onClick={star}><Star size={19} fill={stars.has(word.id) ? "currentColor" : "none"} /></button>
          <button className="icon-button" aria-label="Tùy chọn thẻ" onClick={() => open("card")}><MoreVertical size={21} /></button>
        </div>
      </div>
      <article className={"flashcard-face" + (flipped ? " flipped" : "")}>
        <button type="button" className="flashcard-flip" onClick={() => remember(word.id, !flipped, order)}>
          <span className="flashcard-side">{flipped ? "Mặt sau" : "Mặt trước"}</span>
          <span className="flashcard-prompt" aria-live="polite" lang={english ? "en" : "vi"}>{english ? word.term : word.meaning}</span>
          {english && <span className="flashcard-ipa">{[word.pos, ...(word.pronunciations?.length ? word.pronunciations.map(p => [p.region, p.ipa].filter(Boolean).join(" ")) : [word.ipa])].filter(Boolean).join(" · ")}</span>}
          {english && (flipped ? preferences.meaning : preferences.frontMeaning) && <span lang="vi">{word.meaning}</span>}
          {(flipped ? preferences.example : preferences.frontExample) && word.example && <span className="flashcard-example"><span lang="en">{word.example}</span>{word.exampleVi && <span lang="vi">{word.exampleVi}</span>}</span>}
          <span className="flashcard-hint"><RotateCcw size={15} /> Lật thẻ</span>
        </button>
        {(flipped ? preferences.image : preferences.frontImage) && <ContentPhoto key={word.id} image={word.image} />}
      </article>
      <div className="word-pronunciation flashcards-audio">{english && (["UK", "US"] as const).map(region => <button className="text-button" key={region} aria-label={"Nghe " + region} onClick={() => speak(word.term, notice, region === "UK" ? "en-GB" : "en-US")}><Volume2 size={18} /> {region}</button>)}</div>
      <div className="row between flashcards-controls flashcards-nav">
        <button className="text-button" disabled={index === 0} onClick={() => remember(deck[index - 1], false, order)}><ArrowLeft size={18} /> Trước</button>
        <button className="text-button" aria-pressed={playing} disabled={!preferences.flipSeconds && !preferences.nextSeconds} onClick={() => {
          if (playing) pause();
          else { if (audio && english) speak(word.term, notice); setPlaying(true); }
        }}>{playing ? <Pause size={18} /> : <Play size={18} />}{playing ? "Tạm dừng" : "Tự chạy"}</button>
        <button className="text-button" disabled={!nextId} onClick={() => remember(nextId, false, order)}>Tiếp <ArrowRight size={18} /></button>
      </div>
      {playing && !seconds && <p className="phone-footnote" role="status">{flipped ? "Chọn Tiếp để chuyển thẻ." : "Lật thẻ để tiếp tục."}</p>}
      <p className="phone-footnote">Xem thẻ không thay đổi lịch ôn.</p>
      <button className="button full" onClick={() => navigate("learn", id ?? undefined)}>Học từ trong bộ này</button>
    </> : <Empty title="Chưa có thẻ đánh dấu sao">Chọn Tất cả, rồi bấm ngôi sao trên thẻ muốn ôn lại.</Empty>}
    {panel === "card" && word && <Sheet title="Tùy chọn thẻ" onClose={() => setPanel(null)}>
      <button className="text-button full" onClick={() => { if (remember(word.id, !flipped, order)) setPanel(null); }}>Lật thẻ</button>
      <button className="text-button full" onClick={() => { star(); setPanel(null); }}>{stars.has(word.id) ? "Bỏ đánh dấu sao" : "Đánh dấu sao"}</button>
      <button className="text-button full" onClick={() => navigate("dictionary", word.term)}>Tra trong từ điển</button>
    </Sheet>}
    {panel === "settings" && <Sheet title="Cài đặt flashcards" onClose={() => setPanel(null)}>
      <div className="flashcards-settings">
        <label className="vocab-setting">Mặt trước<select aria-label="Mặt trước" value={preferences.front} onChange={e => patch({ front: e.target.value === "word" ? "word" : "meaning" })}><option value="word">Từ tiếng Anh</option><option value="meaning">Nghĩa tiếng Việt</option></select></label>
        <fieldset><legend>Nội dung bổ sung</legend><div className="flashcards-options">
          <span /><span>Mặt trước</span><span>Mặt sau</span>
          {([["Ảnh", "frontImage", "image"], ["Ví dụ Anh–Việt", "frontExample", "example"], ["Nghĩa bổ sung", "frontMeaning", "meaning"], ["Tự đọc từ tiếng Anh", "audioFront", "audioBack"]] as const).map(([label, first, last]) => <div className="flashcards-option" key={first}>
            <span>{label}</span>
            <input type="checkbox" aria-label={label + " ở mặt trước"} checked={!!preferences[first]} onChange={e => patch({ [first]: e.target.checked })} />
            <input type="checkbox" aria-label={label + " ở mặt sau"} checked={preferences[last]} onChange={e => patch({ [last]: e.target.checked })} />
          </div>)}
        </div><small>Tự đọc hoạt động ở mặt có từ tiếng Anh.</small></fieldset>
        <fieldset><legend>Tự chạy</legend>
          {([["flipSeconds", "Lật sau (giây)"], ["nextSeconds", "Chuyển sau (giây)"]] as const).map(([key, label]) => <label className="vocab-setting" key={key}>{label}<input type="number" min={0} max={60} step="any" value={preferences[key]} onChange={e => patch({ [key]: Math.min(60, Math.max(0, Number(e.target.value) || 0)) })} /></label>)}
          <small>0 giây để thao tác thủ công ở mặt tương ứng.</small>
        </fieldset>
      </div>
    </Sheet>}
  </section>;
}
