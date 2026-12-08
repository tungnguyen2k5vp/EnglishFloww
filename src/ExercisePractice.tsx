import { useEffect, useRef, useState } from "react";
import { Headphones, Mic, Play, Square } from "lucide-react";
import { ContentPhoto } from "./ContentPhoto";
import { Empty, Scene, TextLookup } from "./components";
import { mediaLessons } from "./data";
import { event, questionAnswer } from "./domain";
import { exerciseAnswer, exerciseBlanks, isExerciseMode, parseExerciseAttempt, type ExerciseAttempt, type ExerciseLevel, type ExerciseMode } from "./exercise-practice";
import { PronunciationFeedback } from "./LearningAssessment";
import type { Navigate } from "./MobileApp";
import { AudioDock, Exercises } from "./MobileDetails";
import type { LookupHandler, MediaLesson, Segment } from "./model";
import { useStore } from "./store";
import { ShadowRecorder } from "./ShadowRecorder";
import "./exercise-practice.css";

type Mode = ExerciseMode;
const modes: Record<Mode, { label: string; help: string }> = {
  gap: { label: "Nghe và điền từ", help: "Nghe bài và điền một từ vào mỗi ô trống." },
  phrase: { label: "Nghe và hoàn thành cụm từ", help: "Nghe bài và điền cả cụm từ vào mỗi ô trống." },
  transcript: { label: "Nghe và đọc", help: "Đọc bản chép lời khi nghe rồi trả lời câu hỏi bên dưới." },
  dictation: { label: "Nghe chép chính tả", help: "Nghe từng đoạn và chép lại lời bạn nghe." },
  shadow: { label: "Nói nhại", help: "Nghe mẫu, nói theo và nghe lại bản ghi để tự đối chiếu." },
};
const newAttempt = (): ExerciseAttempt => ({ id: crypto.randomUUID(), answers: {}, index: 0, revealed: false });

function useExerciseDraft(key: string, valid: (value: string) => boolean) {
  const { state, update, notice } = useStore();
  const localKey = "englishflow.exercise.v1." + key;
  const [pending, setPending] = useState<string>();
  function clearPending() {
    setPending(undefined);
    try { localStorage.removeItem(localKey); } catch { /* The primary copy is already saved. */ }
  }
  function write(value: string) {
    if (update(s => s.exerciseDrafts?.[key] === value ? s : { ...s, exerciseDrafts: { ...s.exerciseDrafts, [key]: value } })) {
      clearPending();
    } else {
      setPending(value);
      try { localStorage.setItem(localKey, value); }
      catch { notice("Không lưu được bản nháp. Hãy kiểm tra bộ nhớ trước khi thoát."); }
    }
  }
  useEffect(() => {
    try {
      const legacy = localStorage.getItem(localKey);
      if (legacy && valid(legacy)) write(legacy);
    } catch { /* The previous checkpoint remains available from AppState. */ }
  }, [localKey]);
  return [pending ?? state.exerciseDrafts?.[key], write] as const;
}

export function ExercisePractice({ id, navigate, onLookup }: { id: string | null; navigate: Navigate; onLookup?: LookupHandler }) {
  const [lessonId, level, extra] = (id ?? "").split(":");
  const lesson = mediaLessons.find(item => item.id === lessonId);
  if (!level && extra === undefined) return <Exercises id={id} navigate={navigate} />;
  if (!lesson || extra !== undefined || (level !== "easy" && level !== "hard") || !lesson.segments.length) {
    return <Empty title="Không tìm thấy bài tập"><button className="button" onClick={() => navigate("exercises")}>Về danh mục</button></Empty>;
  }
  return <Practice key={id} lesson={lesson} level={level} onLookup={onLookup} />;
}

function Practice({ lesson, level, onLookup }: { lesson: MediaLesson; level: ExerciseLevel; onLookup?: LookupHandler }) {
  const { notice } = useStore();
  const path = lesson.id + ":" + level;
  const [selected, setMode] = useExerciseDraft(path, isExerciseMode);
  const mode = isExerciseMode(selected) ? selected : "gap";
  const audio = useRef<HTMLFieldSetElement>(null);
  const [captureActive, setCaptureActive] = useState(false);
  const pauseModel = () => audio.current?.querySelector("audio")?.pause();
  function replay(segment: Segment) {
    const player = audio.current?.querySelector("audio");
    if (!player?.currentSrc || player.error || !player.readyState) {
      notice("Chưa phát được đoạn này. Hãy kiểm tra trình phát bên dưới.");
      return;
    }
    window.dispatchEvent(new CustomEvent("englishflow-media-seek", {
      detail: { id: lesson.id, start: segment.start, end: segment.end },
    }));
  }
  return <>
    <label className="exercise-mode">Dạng bài
      <select value={mode} onChange={e => {
        const next = e.target.value as Mode;
        pauseModel();
        setCaptureActive(false);
        setMode(next);

      }}>
        {Object.entries(modes).map(([value, item]) => <option value={value} key={value}>{item.label}</option>)}
      </select>
    </label>
    <div className="exercise-title">
      <h2 className="exercise-heading">{lesson.title}</h2>
      <p>{lesson.topic} · {lesson.duration} · {level === "easy" ? "Dễ" : "Khó"}</p>
    </div>
    <div className="exercise-cover">{lesson.image ? <ContentPhoto image={lesson.image} test /> : <Scene kind={lesson.scene} />}</div>
    <p className="exercise-instructions">{modes[mode].help}</p>
    <PracticeMode key={mode} {...{ lesson, level, mode, onLookup, pauseModel, replay }} storageKey={path + "." + mode} onCapture={setCaptureActive} />
    <fieldset className="exercise-dock" ref={audio} disabled={captureActive} onPlayCapture={() => window.dispatchEvent(new Event("englishflow-exercise-model-playing"))}>
      <AudioDock src={lesson.src} lessonId={lesson.id} />
    </fieldset>
  </>;
}

type PracticeProps = {
  lesson: MediaLesson;
  level: ExerciseLevel;
  mode: Mode;
  onLookup?: LookupHandler;
  pauseModel: () => void;
  replay: (segment: Segment) => void;
  storageKey: string;
  onCapture: (active: boolean) => void;
};
const answerProps = { autoComplete: "off", autoCapitalize: "none", spellCheck: false, lang: "en" };

function PracticeMode({ lesson, level, mode, onLookup, pauseModel, replay, storageKey, onCapture }: PracticeProps) {
  const { state, update } = useStore();
  const [saved, write] = useExerciseDraft(storageKey, value => Boolean(parseExerciseAttempt(value)));
  const [fresh] = useState(newAttempt);
  const attempt = parseExerciseAttempt(saved) ?? fresh;
  const setAttempt = (next: ExerciseAttempt) => write(JSON.stringify(next));
  const [translation, setTranslation] = useState(level === "easy");

  const completed = state.events.find(entry => entry.id === attempt.id && entry.kind === "practice");
  const graded = mode !== "shadow" && (mode !== "transcript" || lesson.questions.length > 0);
  const shown = Boolean(completed || attempt.revealed);
  const easy = level === "easy";
  const { segments } = lesson;
  const position = Math.min(attempt.index, segments.length - 1);
  const gaps = mode === "gap" || mode === "phrase" ? segments.map(segment => exerciseBlanks(segment.en, mode, level)) : [];
  const gapAnswers = gaps.flat().map(gap => gap.answer);
  const expected = mode === "dictation" ? segments.map(segment => segment.en) : mode === "transcript" ? lesson.questions.map(question => question.answer) : gapAnswers;
  const answers = attempt.answers;
  const input = (i: number, value: string) => setAttempt({ ...attempt, answers: { ...attempt.answers, [i]: value } });
  const isCorrect = (i: number) => mode === "transcript" ? questionAnswer(lesson.questions[i], answers[i] ?? "", "choice") : exerciseAnswer(answers[i] ?? "") === exerciseAnswer(expected[i]);
  const feedback = (i: number) => completed ? isCorrect(i) ? "gap-correct" : "gap-incorrect" : "";
  const lookup = (segment: Segment, index: number) => onLookup
    ? <TextLookup text={segment.en} onLookup={(term, context) => { pauseModel(); onLookup(term, context); }} context={{ kind: "media", id: lesson.id, title: lesson.title, en: segment.en, vi: segment.vi, position: index }} />
    : segment.en;

  function submit() {
    if (completed) return;
    const flags = expected.map((_, i) => isCorrect(i));
    const score = flags.filter(Boolean).length;
    const result = event("practice", lesson.id + ":" + level + ":" + mode, {
      id: attempt.id,
      ...(graded ? {
        score, total: expected.length, correct: score === expected.length,
        mistakes: expected.flatMap((answer, i) => flags[i] ? [] : [answer]),
      } : {}),
    });
    update(s => s.events.some(entry => entry.id === result.id) ? s : {
      ...s,
      exerciseDrafts: { ...s.exerciseDrafts, [storageKey]: JSON.stringify(attempt) },
      events: [...s.events, result],
    });
  }

  let gapIndex = 0;
  return <>
    {gaps.length > 0 && <div className={"gap-article" + (mode === "phrase" ? " exercise-phrases" : "")}>{segments.map((segment, index) => {
      const blanks = gaps[index];
      return <p key={index} lang="en">{blanks.map((gap, local) => {
        const i = gapIndex++;
        return <span className="exercise-gap" key={gap.start}>
          {segment.en.slice(blanks[local - 1]?.end ?? 0, gap.start)}
          <input {...answerProps} aria-label={(mode === "gap" ? "Từ còn thiếu " : "Cụm từ còn thiếu ") + (i + 1)} maxLength={100}
            className={feedback(i)} value={answers[i] ?? ""} disabled={shown}
            onChange={e => input(i, e.target.value)} placeholder={easy && gap.answer.length > 1 ? gap.answer[0] + "…" : String(i + 1)} />
          {shown && <strong className="exercise-key"><span className="sr-only">{completed ? isCorrect(i) ? "Đúng. " : "Chưa đúng. " : ""}Đáp án </span> {gap.answer}</strong>}
        </span>;
      })}{segment.en.slice(blanks.at(-1)?.end ?? 0)}{shown && <small className="translation" lang="vi">{segment.vi}</small>}</p>;
    })}</div>}

    {mode === "dictation" && <div className="exercise-items">{segments.map((segment, i) => <section key={i}>
      <div className="row between">
        <label htmlFor={"dictation-" + i}>Đoạn {i + 1}{easy && <small> · {exerciseAnswer(segment.en).split(" ").length} từ</small>}</label>
        <button className="text-button" onClick={() => replay(segment)}><Headphones size={17} /> Nghe đoạn <span className="sr-only">{i + 1}</span></button>
      </div>
      <textarea id={"dictation-" + i} {...answerProps} rows={3} maxLength={3000} className={feedback(i)}
        value={answers[i] ?? ""} disabled={shown} onChange={e => input(i, e.target.value)} />
      {shown && <p className="exercise-key">{completed && (isCorrect(i) ? "Đúng" : "Chưa đúng")} <span lang="en">{lookup(segment, i)}</span></p>}
    </section>)}</div>}

    {mode === "transcript" && <>
      <button className="text-button" aria-pressed={translation} onClick={() => setTranslation(!translation)}>{translation ? "Ẩn bản dịch" : "Hiện bản dịch"}</button>
      <div className="exercise-items">{segments.map((segment, i) => <section key={i}>
        <p lang="en">{lookup(segment, i)}</p>
        {translation && <p className="translation">{segment.vi}</p>}
        <button className="text-button" onClick={() => replay(segment)}><Headphones size={17} /> Nghe đoạn {i + 1}</button>
      </section>)}</div>
      {lesson.questions.length > 0 && <div className="exercise-items exercise-questions"><h3>Câu hỏi đọc hiểu</h3>{lesson.questions.map((question, i) => <fieldset key={i} disabled={shown}>
        <legend lang="en">{question.prompt}</legend>
        {question.options.map(option => <label key={option} lang="en"><input type="radio" name={"exercise-question-" + i} checked={answers[i] === option} onChange={() => input(i, option)} />{option}</label>)}
        {shown && <p className="exercise-key">{completed && (isCorrect(i) ? "Đúng · " : "Chưa đúng · ")}{question.answer} · {question.explanation}</p>}
      </fieldset>)}</div>}
    </>}

    {mode === "shadow" && !completed && <ShadowStep key={attempt.id + "/" + position} {...{ lesson, position, easy, pauseModel, replay, onCapture }}
      renderText={() => lookup(segments[position], position)} done={Boolean(answers[position])} onDone={() => input(position, "recorded")} />}

    {mode === "shadow" && !completed && <div className="exercise-actions">
      <button className="button secondary" disabled={position === 0} onClick={() => setAttempt({ ...attempt, index: position - 1 })}>Đoạn trước</button>
      {position < segments.length - 1
        ? <button className="button" disabled={!answers[position]} onClick={() => setAttempt({ ...attempt, index: position + 1 })}>Đoạn tiếp</button>
        : <button className="button" disabled={!segments.every((_, i) => answers[i])} onClick={submit}>Hoàn thành</button>}
    </div>}

    {mode !== "shadow" && !completed && <div className="exercise-actions">
      {(!graded || !attempt.revealed) && <button className="button" disabled={graded && !expected.every((_, i) => exerciseAnswer(answers[i] ?? ""))}
        onClick={submit}>{graded ? "Kiểm tra" : "Hoàn thành"}</button>}
      {graded && !attempt.revealed && <button className="button secondary" onClick={() => setAttempt({ ...attempt, revealed: true })}>Hiện đáp án</button>}
      {attempt.revealed && <button className="button secondary" onClick={() => setAttempt(newAttempt())}>Làm lại</button>}
    </div>}

    {completed && <div className="exercise-result" role="status">
      <h3>{graded ? "Đúng " + completed.score + "/" + completed.total : "Đã hoàn thành bài tập"}</h3>
      {graded && completed.mistakes && completed.mistakes.length > 0 && <p>Xem lại đáp án trong bài, sau đó nghe và thử lại.</p>}
      <button className="button secondary" onClick={() => setAttempt(newAttempt())}>Làm lại</button>
    </div>}

  </>;
}

function ShadowStep({ lesson, position, easy, renderText, done, onDone, pauseModel, replay, onCapture }: {
  lesson: MediaLesson;
  position: number;
  easy: boolean;
  renderText: () => React.ReactNode;
  done: boolean;
  onDone: () => void;
  pauseModel: () => void;
  replay: (segment: Segment) => void;
  onCapture: (active: boolean) => void;
}) {
  const [show, setShow] = useState(easy);
  const segment = lesson.segments[position];
  return <div className="exercise-shadow">
    <div className="row between"><strong>Đoạn {position + 1}/{lesson.segments.length}</strong><button className="text-button" aria-pressed={show} onClick={() => setShow(!show)}>{show ? "Ẩn lời mẫu" : "Hiện lời mẫu"}</button></div>
    {show && <><p lang="en">{renderText()}</p>{easy && <p className="translation">{segment.vi}</p>}</>}
    <ShadowRecorder onDone={onDone} onCapture={onCapture} pauseModel={pauseModel}
      render={({ phase, ready, clip, error, start, stop, play, stopPlayback }) => <>
        <div className="exercise-actions">
          <button className="button secondary" disabled={phase === "recording" || phase === "requesting" || phase === "saving"} onClick={() => { stopPlayback(); replay(segment); }}><Headphones size={18} /> Nghe mẫu</button>
          <button className="button" disabled={phase === "requesting" || phase === "saving"} onClick={phase === "recording" ? stop : start}>
            {phase === "recording" ? <Square size={17} /> : <Mic size={17} />}
            {phase === "recording" ? "Dừng ghi âm" : phase === "requesting" ? "Đang chờ microphone…" : phase === "saving" ? "Đang lưu bản ghi…" : "Ghi âm"}
          </button>
          {ready && <button className="button secondary" disabled={phase === "recording" || phase === "requesting" || phase === "saving"} onClick={phase === "playing" ? stopPlayback : play}><Play size={17} /> {phase === "playing" ? "Dừng nghe" : "Nghe bản ghi"}</button>}
        </div>
        {error && <p className="audio-error" role="alert">{error}</p>}
        {done && <p role="status">{ready ? "Đã ghi âm. Nghe lại để so với giọng mẫu." : "Đã ghi âm đoạn này trong lượt luyện."}</p>}
        {ready && <PronunciationFeedback reference={segment.en} target={"exercises:" + lesson.id + "/" + position} clip={clip} ready={phase === "idle"} />}
      </>}
    />
  </div>;

}



