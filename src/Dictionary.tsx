import { useState } from "react";
import { ArrowUpRight, BookA, Clock3 } from "lucide-react";
import {
  Badge,
  DictionaryEntry,
  Empty,
  SearchBox,
  allWords,
} from "./components";
import { DICTIONARY_HEADWORDS } from "./dictionary-service";
import { useDictionarySearch } from "./useDictionarySearch";
import { useStore } from "./store";
import type { Word } from "./model";

export function Dictionary() {
  const { state, update } = useStore();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Word | null>(null);
  const dictionary = allWords(state);
  const {results,loading,error,retry} = useDictionarySearch(dictionary,query);
  const word = selected && (dictionary.find(w=>w.id===selected.id) ?? selected);
  function open(w: Word) {
    setSelected(w);
    update((s) => ({
      ...s,
      searches: [w.term, ...s.searches.filter((x) => x !== w.term)].slice(0, 8),
    }));
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>
            Hiểu từng từ mới<span className="heading-dot">.</span>
          </h1>
          <p>Tra nghĩa, nghe phát âm, lưu vào hành trang của bạn.</p>
        </div>
        <span className="library-stamp">
          <BookA size={29} />
        </span>
      </div>
      <div className="dictionary-search">
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Nhập từ tiếng Anh hoặc nghĩa tiếng Việt…"
          label="Tìm từ điển"
        />
        <span className="small muted">
          {DICTIONARY_HEADWORDS.toLocaleString("vi-VN")} mục từ Anh–Việt ngoại tuyến · Có hỗ trợ cụm từ
        </span>
      </div>
      {state.searches.length > 0 && (
        <div className="recent-searches">
          <Clock3 size={16} />
          <span className="small muted">Gần đây</span>
          {state.searches.map((s) => (
            <button
              className="chip"
              key={s}
              onClick={() => {
                setQuery(s);
              }}
            >
              {s}
            </button>
          ))}
          <button
            className="text-button small"
            onClick={() => update((s) => ({ ...s, searches: [] }))}
          >
            Xóa lịch sử
          </button>
        </div>
      )}
      <div className="dictionary-layout">
        <section>
          <div className="section-title">
            <h2>
              {query ? "Kết quả tìm kiếm" : "Bắt đầu từ những từ quen thuộc"}
            </h2>
            <span className="small muted">{results.length} từ</span>
          </div>
          {loading && <p role="status">Đang tra từ…</p>}
          {error && <p role="alert">{error}<button className="text-button" onClick={retry}>Thử lại</button></p>}
          <div className="dictionary-results">
            {results.map((w) => (
              <button
                key={w.id}
                className={`dictionary-result ${selected?.id === w.id ? "active" : ""}`}
                onClick={() => open(w)}
              >
                <div>
                  <strong>{w.term}</strong>
                  <span>
                    {w.ipa} · {w.pos}
                  </span>
                  <p>{w.meaning}</p>
                </div>
                <div className="result-right">
                  <Badge>{w.level}</Badge>
                  <ArrowUpRight size={17} />
                </div>
              </button>
            ))}
          </div>
          {!loading && !error && !results.length && (
            <Empty title="Chưa tìm thấy từ">
              Kiểm tra chính tả hoặc thêm từ và nghĩa vào bộ từ cá nhân.
            </Empty>
          )}
        </section>
        <aside className="panel dictionary-detail">
          {word ? (
            <DictionaryEntry key={word.id} word={word} />
          ) : (
            <Empty title="Một từ mới, một góc nhìn mới">
              Chọn một kết quả để xem nghĩa, ví dụ và lưu từ.
            </Empty>
          )}
        </aside>
      </div>
    </>
  );
}
