import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FolderPlus,
  Layers,
  Plus,
  RotateCcw,
  Upload,
  Volume2,
} from "lucide-react";
import { Badge, Empty, SearchBox, allWords, speak } from "./components";
import { newSaved, parseVocabulary } from "./domain";
import { addCatalogPack, mergeWords, removeMember, saveWord, toggleSuspend } from "./vocabulary-library";
import { VocabularyStudy } from "./MobileVocabulary";
import { download, useStore } from "./store";
import type { Collection, Level } from "./model";
import { PackCatalog } from "./PackCatalog";
import { libraryPacks } from "./open-content-data";

export function Vocabulary({
  onLookup,
  onReview,
  initialCollectionId,
}: {
  onLookup: (s: string) => void;
  onReview: () => void;
  initialCollectionId?: string;
}) {
  const { state, update, notice } = useStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<string | null>(initialCollectionId ?? null);
  const [editing, setEditing] = useState<Collection | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");
  const [catalogOpen,setCatalogOpen]=useState(false);
  const dictionary = allWords(state);
  const collection = state.collections.find((c) => c.id === active)??libraryPacks.find(c=>c.id===active);
  const owned=!collection||state.collections.some(c=>c.id===collection.id);
  const matching = dictionary
    .filter(
      (w) =>
        (active
          ? collection?.wordIds.includes(w.id)
          : !!state.saved[w.id]) &&
        (filter === "all" || w.level === filter) &&
        (w.term + " " + w.meaning).toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "alpha"
        ? a.term.localeCompare(b.term)
        : sort === "difficult"
          ? (state.saved[b.id]?.lapses ?? 0) - (state.saved[a.id]?.lapses ?? 0)
          : (state.saved[b.id]?.added ?? 0) - (state.saved[a.id]?.added ?? 0),
    );
  const shown = matching.slice((page - 1) * 8, page * 8);
  if(catalogOpen)return <><button className="text-button back-button" onClick={()=>setCatalogOpen(false)}><ArrowLeft size={17}/>Thư viện của bạn</button><PackCatalog onOpen={id=>{setActive(id);setPage(1);setQuery("");setFilter("all");setCatalogOpen(false);}}/></>;
  if(collection&&!owned)return <div className="pack-preview"><button className="text-button back-button" onClick={()=>setCatalogOpen(true)}><ArrowLeft size={17}/>Kho bộ từ</button><h1>{collection.name}</h1><p>{collection.wordIds.length} từ · {collection.level}</p><p>{collection.description}</p><button className="button" onClick={()=>{if(update(s=>addCatalogPack(s,collection)))notice("Đã thêm bộ từ vào thư viện.");}}>Thêm bộ từ vào thư viện</button>{matching.map(w=><article className="pack-word" key={w.id}><button className="text-button" onClick={()=>onLookup(w.id)}>{w.term}</button><p>{w.pos} · {w.ipa}</p><p>{w.meaning}</p><p>{w.example}</p><small>{w.exampleVi}</small></article>)}</div>;
  function importWords(file?: File) {
    if (!file) return;
    if (file.size > 5_000_000) {
      notice("Tệp tối đa 5 MB.");
      return;
    }
    file
      .text()
      .then((text) => {
        const imported = parseVocabulary(text);
        if (
          update((s) => {
            const folder = s.collections.find(c => c.id === (active ?? s.collections[0].id));
            if (!folder) throw Error("Bộ từ này không còn tồn tại.");
            return mergeWords(s,imported,folder,true);
          })
        )
          notice(`Đã nhập ${imported.length} từ (ID đã có được giữ nguyên).`);
      })
      .catch((e) => notice(e.message));
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR WORDS, YOUR WORLD</span>
          <h1>
            Từ vựng của bạn<span className="heading-dot">.</span>
          </h1>
          <p>Lưu hôm nay. Nhớ lâu hơn mỗi ngày.</p>
        </div>
        <button className="button" onClick={onReview}>
          <RotateCcw size={17} /> Ôn tập đến hạn
        </button>
      </div>
      <div className="section-title">
        <h2>
          Bộ sưu tập từ vựng{" "}
          <span className="count">{state.collections.length}</span>
        </h2>
        <button
          className="text-button"
          onClick={() => {
            setEditing(null);
            setShowForm(true);
            setFormError("");
          }}
        >
          <FolderPlus size={17} /> Tạo bộ từ
        </button>
      </div>
      {showForm && (
        <form
          className="panel collection-form"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const name = String(data.get("name")).trim();
            if (!name) {
              setFormError("Tên bộ từ không được để trống.");
              return;
            }
            if (
              state.collections.some(
                (c) =>
                  c.id !== editing?.id &&
                  c.name.toLowerCase() === name.toLowerCase(),
              )
            ) {
              setFormError("Tên bộ từ đã tồn tại.");
              return;
            }
            const next: Collection = {
              id: editing?.id ?? crypto.randomUUID(),
              name,
              description: String(data.get("description")).trim(),
              level: String(data.get("level")) as Level,
              topic: editing?.topic ?? "Personal",
              wordIds: editing?.wordIds ?? [],
            };
            if (
              update((s) => ({
                ...s,
                collections: editing
                  ? s.collections.map((c) => (c.id === editing.id ? next : c))
                  : [...s.collections, next],
              }))
            ) {
              setShowForm(false);
              notice("Đã lưu bộ từ.");
            }
          }}
        >
          <h3>{editing ? "Chỉnh sửa bộ từ" : "Tạo bộ từ riêng"}</h3>
          <label className="field">
            Tên bộ từ
            <input
              name="name"
              required
              maxLength={80}
              defaultValue={editing?.name ?? ""}
            />
          </label>
          <label className="field">
            Mô tả
            <input
              name="description"
              maxLength={500}
              defaultValue={editing?.description ?? ""}
            />
          </label>
          <label className="field">
            Trình độ
            <select name="level" defaultValue={editing?.level ?? "B1"}>
              <option>A1</option><option>A2</option>
              <option>B1</option>
              <option>B2</option>
            </select>
          </label>
          {formError && (
            <p role="alert" className="error-text">
              {formError}
            </p>
          )}
          <div className="row">
            <button type="submit" className="button">
              Lưu bộ từ
            </button>
            <button
              type="button"
              className="button secondary"
              onClick={() => setShowForm(false)}
            >
              Hủy
            </button>
          </div>
        </form>
      )}
      <div className="collection-grid">
        <button className="collection-card" onClick={()=>setCatalogOpen(true)}><Layers size={24}/><h3>TOEIC, IELTS và các chủ đề</h3><p>Xem bộ từ theo trình độ rồi thêm vào thư viện.</p><span>Khám phá kho từ <ArrowRight size={16}/></span></button>
        {state.collections.map((c, i) => (
          <button
            key={c.id}
            className={`collection-card tone-${i % 4} ${active === c.id ? "active" : ""}`}
            onClick={() => {
              setActive(c.id);
              setPage(1);
            }}
          >
            <div className="row between">
              <span className="collection-icon">
                <Layers size={22} />
              </span>
              <Badge>{c.level}</Badge>
            </div>
            <h3>{c.name}</h3>
            <p>{c.description}</p>
            <span className="small">
              {
                c.wordIds.length
              }{" "}
              từ <ArrowRight size={15} />
            </span>
          </button>
        ))}
      </div>
      <div className="section-title word-section">
        <h2>
          {collection?.name ?? "Từ đã lưu"}{" "}
          <span className="count">{matching.length}</span>
        </h2>
        <div className="row">
          {collection && (
            <>
              <button
                className="text-button"
                onClick={() => {
                  setEditing(collection);
                  setShowForm(true);
                }}
              >
                Chỉnh sửa
              </button>
              <button
                className="text-button"
                onClick={() => {
                  setActive(null);
                  setPage(1);
                }}
              >
                Tất cả từ đã lưu
              </button>
            </>
          )}
        </div>
      </div>
      <div className="filterbar">
        <SearchBox
          value={query}
          onChange={(s) => {
            setQuery(s);
            setPage(1);
          }}
          placeholder="Tìm từ hoặc nghĩa tiếng Việt…"
        />
        <select
          aria-label="Lọc trình độ từ vựng"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">Mọi trình độ</option>
          <option>A1</option><option>A2</option>
          <option>B1</option>
          <option>B2</option>
        </select>
        <select
          aria-label="Sắp xếp từ vựng"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="newest">Mới lưu gần đây</option>
          <option value="alpha">A → Z</option>
          <option value="difficult">Hay quên nhất</option>
        </select>
      </div>
      {collection && (
        <div className="row collection-actions">
          <button
            className="button secondary"
            onClick={() => {
              if (
                update((s) => {
                  const saved = { ...s.saved };
                  for (const id of collection.wordIds)
                    saved[id] ??= newSaved(id, collection.id);
                  return { ...s, saved };
                })
              )
                notice("Đã thêm các từ trong bộ vào danh sách ôn tập.");
            }}
          >
            <Plus size={16} /> Lưu cả bộ để ôn
          </button>
          <label className="inline-label">
            Thêm từ vào bộ
            <select
              aria-label="Thêm từ vào bộ"
              value=""
              onChange={(e) => {
                const id = e.target.value;
                if (id)
                  update((s) => ({
                    ...s,
                    collections: s.collections.map((c) =>
                      c.id === collection.id
                        ? { ...c, wordIds: [...c.wordIds, id] }
                        : c,
                    ),
                  }));
              }}
            >
              <option value="">Chọn từ…</option>
              {dictionary
                .filter((w) => !collection.wordIds.includes(w.id))
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.term}
                  </option>
                ))}
            </select>
          </label>
        </div>
      )}
      <div className="word-list">
        {shown.map((w) => (
          <div className="word-row" key={w.id}>
            <button className="word-name" onClick={() => onLookup(w.id)}>
              <strong>{w.term}</strong>
              <span>{w.ipa}</span>
            </button>
            <div className="word-meaning">
              <span>{w.meaning}</span>
              <small>{w.example}</small>
            </div>
            <Badge>{w.level}</Badge>
            <button
              className="icon-button"
              aria-label={`Phát âm ${w.term}`}
              onClick={() => speak(w.term, notice)}
            >
              <Volume2 size={18} />
            </button>
            <button
              className={`button small ${state.saved[w.id] ? "secondary" : ""}`}
              onClick={() =>
                update((s) => {
                  return s.saved[w.id] ? toggleSuspend(s,w.id) : saveWord(s,w,active ?? s.collections[0].id);
                })
              }
            >
              {state.saved[w.id] ? state.saved[w.id].suspended ? "Tiếp tục ôn" : "Tạm ngừng ôn" : "Lưu từ"}
            </button>
            {collection?.wordIds.includes(w.id) && (
              <button
                className="text-button small"
                aria-label={`Bỏ ${w.term} khỏi bộ`}
                onClick={() =>
                  update(s => removeMember(s,collection.id,w.id))
                }
              >
                Bỏ khỏi bộ
              </button>
            )}
          </div>
        ))}
      </div>
      {!matching.length && (
        <Empty
          title={
            query ? "Không tìm thấy từ phù hợp" : "Bắt đầu bộ từ của riêng bạn"
          }
        >
          Tra từ trong từ điển hoặc mở một bộ sưu tập và lưu những từ bạn muốn
          học.
        </Empty>
      )}
      <div className="row between pagination">
        <div className="row">
          <button
            className="text-button"
            onClick={() =>
              download(
                "englishflow-vocabulary.json",
                JSON.stringify(matching, null, 2),
              )
            }
          >
            <Download size={16} /> Xuất từ (JSON)
          </button>
          <label className="text-button file-button">
            <Upload size={16} /> Nhập từ (JSON)
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => {
                importWords(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        {matching.length > 8 && (
          <div className="row">
            <button
              className="icon-button"
              aria-label="Trang trước"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              <ArrowLeft size={18} />
            </button>
            <span>
              {page}/{Math.ceil(matching.length / 8)}
            </span>
            <button
              className="icon-button"
              aria-label="Trang sau"
              disabled={page >= Math.ceil(matching.length / 8)}
              onClick={() => setPage(page + 1)}
            >
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export function Review({ onVocabulary }: { onLookup: (s: string) => void; onVocabulary: () => void }) {
  return <section className="desktop-study"><h1>Ôn tập thông minh</h1><VocabularyStudy desktop kind="review" id={null} navigate={onVocabulary}/></section>;
}
