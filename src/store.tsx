import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { AppState, VocabSession } from "./model";
import { dayKey, initialState, STORAGE_KEY, validateState, event } from "./domain";
import { activeSeconds } from "./activity-clock";

type Store = {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => boolean;
  notice: (message: string) => void;
};
const Context = createContext<Store>(null!);
const readStored = () => window.EnglishFlowDevice?.readState?.() || localStorage.getItem(STORAGE_KEY);
const draftKey = "englishflow.study-draft";
export function readStudyDraft(x: VocabSession) {
  if (x.checked) return x.answer;
  try {
    const d = JSON.parse(window.EnglishFlowDevice?.readDraft?.() || localStorage.getItem(draftKey) || "null");
    if (d?.id === x.id && d.index === x.index && typeof d.text === "string" && d.text.length <= 1000) return d.text as string;
  } catch { /* A damaged optional draft cannot invalidate the previous checkpoint. */ }
  return x.answer;
}
export function writeStudyDraft(x: VocabSession, text: string) {
  const json = JSON.stringify({id:x.id,index:x.index,text:text.slice(0,1000)});
  if (window.EnglishFlowDevice?.saveDraft) {
    if (!window.EnglishFlowDevice.saveDraft(json)) throw Error("Android chưa lưu bản nháp");
  } else localStorage.setItem(draftKey,json);
}
export const useStore = () => useContext(Context);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [startupError, setStartupError] = useState("");
  const [state, setState] = useState<AppState>(() => {
    try {
      const raw = readStored();
      return raw ? validateState(JSON.parse(raw)) : initialState();
    } catch {
      return initialState();
    }
  });
  const current = useRef(state);
  const storedRaw = useRef<string | null>(null);
  const blocked = useRef(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const audioError = (event: Event) => { const detail = (event as CustomEvent).detail; if (detail?.state === "error" && typeof detail.message === "string") setMessage(detail.message); };
    window.addEventListener("ef-audio", audioError);
    return () => window.removeEventListener("ef-audio", audioError);
  }, []);
  useEffect(() => {
    try {
      const raw = readStored();
      if (raw) validateState(JSON.parse(raw));
      storedRaw.current = raw;
    } catch {
      blocked.current = true;
      setStartupError(
        "Dữ liệu lưu trên thiết bị bị lỗi hoặc bộ nhớ không truy cập được. Bản gốc được giữ nguyên; hãy tải bản gốc để khôi phục trước khi bắt đầu lại.",
      );
    }
  }, []);
  function update(fn: (s: AppState) => AppState) {
    if (blocked.current) {
      setMessage(
        "Đang bảo vệ dữ liệu cũ. Hãy xử lý thông báo khôi phục trước.",
      );
      return false;
    }
    try {
      const raw = readStored();
      if (raw !== storedRaw.current) {
        current.current = raw ? validateState(JSON.parse(raw)) : initialState();
        storedRaw.current = raw;
        setState(current.current);
      }
      const next = fn(current.current);
      if (next === current.current) return true;
      if(raw&&!window.EnglishFlowDevice&&!localStorage.getItem("englishflow.before-learning-v1")) {
        const prior=JSON.parse(raw);if(prior.learningVersion===undefined)localStorage.setItem("englishflow.before-learning-v1",raw);
      }
      const json = JSON.stringify(next);
      if (window.EnglishFlowDevice?.saveState) {
        if (!window.EnglishFlowDevice.saveState(json)) throw Error("Android chưa lưu được dữ liệu");
        try { localStorage.setItem(STORAGE_KEY, json); } catch { /* Android is authoritative; the WebView copy is only a cache. */ }
      } else localStorage.setItem(STORAGE_KEY, json);
      storedRaw.current = json;
      current.current = next;
      setState(next);
      return true;
    } catch (error) {
      setMessage(
        `Không thể lưu thay đổi: ${error instanceof Error ? error.message : "Bộ nhớ đã đầy"}. Hãy xuất dữ liệu và kiểm tra dung lượng.`,
      );
      return false;
    }
  }
  const updateRef = useRef(update);
  updateRef.current = update;
  useEffect(() => {
    let last = performance.now(), interaction = last, visible = !document.hidden;
    const target = () => document.querySelector(".study-session") ? "vocabulary" : "study";
    let section = target();
    const playheads=new WeakMap<HTMLMediaElement,number>();
    const tick = () => {
      const now = performance.now();
      if(visible) document.querySelectorAll<HTMLMediaElement>("audio,video").forEach(el=>{const old=playheads.get(el);if(!el.paused&&!el.ended&&old!==undefined&&el.currentTime>old+.1)interaction=now;playheads.set(el,el.currentTime);});
      const seconds = activeSeconds(last,now,interaction,visible);
      if (visible && seconds > 0) {
        const name = section, at = Date.now();
        updateRef.current(s => {
          const events = [...s.events];
          let prior = events.length - 1;
          while (prior >= 0 && !(events[prior].kind === "time" && events[prior].target === name && dayKey(events[prior].at) === dayKey(at))) prior--;
          if (prior >= 0) events[prior] = { ...events[prior], seconds:(events[prior].seconds ?? 0)+seconds };
          else events.push(event("time",name,{seconds,at}));
          return {...s,events};
        });
      }
      last = now; visible = !document.hidden; section = target();
    };
    const visibility = tick;
    const interact = (e: Event) => { if (e.isTrusted && !document.hidden) { const now=performance.now(); if (now-interaction>60000) tick(); interaction=now; } };
    const interactions = ["pointerdown","keydown","scroll","touchstart"];
    interactions.forEach(name => window.addEventListener(name,interact,{passive:true,capture:true}));
    window.addEventListener("pagehide",tick);
    window.addEventListener("englishflow-study-clock",tick);
    const id = setInterval(tick, 15000);
    document.addEventListener("visibilitychange", visibility);
    const sync = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const next = validateState(JSON.parse(e.newValue));
          storedRaw.current = e.newValue;
          current.current = next;
          setState(next);
        } catch {
          setMessage(
            "Một thẻ khác đã lưu dữ liệu không hợp lệ. Hãy tải lại để khôi phục.",
          );
        }
      }
    };
    window.addEventListener("storage", sync);
    return () => {
      clearInterval(id);
      window.removeEventListener("pagehide",tick);
      window.removeEventListener("englishflow-study-clock",tick);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("storage", sync);
      interactions.forEach(name => window.removeEventListener(name,interact,true));
    };
  }, []);
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { document.documentElement.dataset.theme = state.profile.theme === "system" ? media.matches ? "dark" : "light" : state.profile.theme; };
    apply(); media.addEventListener("change",apply);
    return () => media.removeEventListener("change",apply);
  }, [state.profile.theme]);
  useEffect(() => {
    if (message) {
      const id = setTimeout(() => setMessage(""), 6000);
      return () => clearTimeout(id);
    }
  }, [message]);
  return (
    <Context.Provider value={{ state, update, notice: setMessage }}>
      {startupError && (
        <div className="recovery" role="alert">
          <p>{startupError}</p>
          <button
            onClick={() => {
              try {
                download(
                  "englishflow-recovery.txt",
                  readStored() ?? "",
                );
              } catch {
                setMessage("Không đọc được bộ nhớ trình duyệt.");
              }
            }}
          >
            Tải bản gốc
          </button>
          <button
            onClick={() => {
              try {
                if (window.EnglishFlowDevice?.saveState && !window.EnglishFlowDevice.saveState(JSON.stringify(initialState()))) throw Error("Android chưa lưu được dữ liệu");
                localStorage.removeItem(STORAGE_KEY);
                blocked.current = false;
                setStartupError("");
              } catch {
                setMessage("Trình duyệt không cho phép truy cập bộ nhớ.");
              }
            }}
          >
            Bắt đầu lại trên thiết bị
          </button>
        </div>
      )}
      {children}
      {message && (
        <div className="toast" role="status">
          {message}
          <button aria-label="Đóng thông báo" onClick={() => setMessage("")}>
            ×
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
export function download(name: string, text: string) {
  if (window.EnglishFlowDevice) {
    if (!window.EnglishFlowDevice.download(name, text))
      throw new Error("Không thể xuất tệp này. Hãy kiểm tra tên và dung lượng dữ liệu.");
    return;
  }
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
