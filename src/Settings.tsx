import { useState } from "react";
import {
  Check,
  Download,
  Monitor,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { initialState } from "./domain";
import { download, readStudyDraft, useStore, writeStudyDraft } from "./store";
import { MediaPacks } from "./MediaPacks";
import { LearningPreferences } from "./LearningPreferences";
import { parseLearningBackup, restoreLearningBackup, serializeLearningBackup } from "./learning-backup";
import { exportBookLibrary, restoreBookLibrary } from "./epub";
import { device, downloadBinary } from "./native";

export function Settings() {
  const { state, update, notice } = useStore();
  const [name, setName] = useState(state.profile.name);
  const [goal, setGoal] = useState(state.profile.goal);
  const [level, setLevel] = useState(state.profile.level);
  const [theme, setTheme] = useState(state.profile.theme);
  const [deleting, setDeleting] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [pending, setPending] = useState<ReturnType<typeof parseLearningBackup> | null>(null);
  const [showBookBackup, setShowBookBackup] = useState(false);
  const [preferenceKey, refreshPreferences] = useState(0);
  function restore(file?: File) {
    if (!file) return;
    setPending(null);
    if (file.size > 32_000_000) {
      notice("Bản sao lưu học tập tối đa 32 MB.");
      return;
    }
    file
      .text()
      .then((text) => setPending(parseLearningBackup(text)))
      .catch((e) => notice(`Bản sao lưu không hợp lệ. ${e.message}`));
  }
  const exportBackup = async () => {
    try {
      const session = state.vocabulary?.session;
      const text = serializeLearningBackup(session ? { ...state, vocabulary: { ...state.vocabulary!, session: { ...session, answer: readStudyDraft(session) } } } : state);
      if (text.length <= 8_000_000) download("englishflow-backup.json", text);
      else await downloadBinary("englishflow-backup.json", new Blob([text], { type: "application/json" }));
    } catch (error) { notice(String(error)); }
  };
  const restoreBooks = async (file?:File) => {
    if (!file) return;
    try {
      if (file.size > 100_000_000) throw Error("Bản sao sách vượt giới hạn 100 MB.");
      await restoreBookLibrary(JSON.parse(await file.text()));
      notice("Đã nhập sách, dấu trang và vị trí đọc từ bản sao.");
    } catch (error) { notice(String(error)); }
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">MAKE ROOM FOR YOUR OWN PACE</span>
          <h1>
            Góc học của bạn<span className="heading-dot">.</span>
          </h1>
          <p>Một mục tiêu vừa sức. Một thói quen lâu dài.</p>
        </div>
      </div>
      <div className="settings-grid">
        <MediaPacks/>
        <LearningPreferences key={preferenceKey}/>
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            if (
              !name.trim() ||
              !Number.isInteger(goal) ||
              goal < 5 ||
              goal > 120
            ) {
              notice("Nhập tên và mục tiêu từ 5 đến 120 phút.");
              return;
            }
            if (
              update((s) => ({
                ...s,
                profile: { ...s.profile, name: name.trim(), goal, level, theme },
              }))
            )
              notice("Đã lưu sở thích học tập.");
          }}
        >
          <div className="section-title">
            <h2>Hồ sơ học tập</h2>
            <Monitor size={21} />
          </div>
          <label className="field">
            Tên hiển thị
            <input
              value={name}
              required
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="field">
            Mục tiêu mỗi ngày (phút)
            <input
              type="number"
              min={5}
              max={120}
              step={1}
              value={goal}
              required
              onChange={(e) => setGoal(Number(e.target.value))}
            />
          </label>
          <label className="field">
            Trình độ ưu tiên
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as typeof level)}
            >
              <option value="A1">A1 · Mới bắt đầu</option>
              <option value="A2">A2 · Sơ cấp</option>
              <option value="B1">B1 · Trung cấp</option>
              <option value="B2">B2 · Trên trung cấp</option>
            </select>
          </label>
          <label className="field">
            Giao diện
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as typeof theme)}
            >
              <option value="light">Sáng · Garden</option>
              <option value="dark">Tối · Forest</option>
              <option value="system">Theo hệ thống</option>
            </select>
          </label>
          <label className="field">
            Ngôn ngữ giao diện
            <input readOnly value="Tiếng Việt · Nội dung học tiếng Anh" />
          </label>
          <button type="submit" className="button">
            <Check size={17} /> Lưu thay đổi
          </button>
        </form>
        <div className="settings-stack">
          <section className="panel">
            <div className="section-title">
              <h2>Dữ liệu của bạn</h2>
              <ShieldCheck size={21} />
            </div>
            <p>
              Đây là bản học cục bộ trên một thiết bị, không có tài khoản hoặc
              đăng nhập máy chủ. Dữ liệu được lưu trong trình duyệt hiện tại;
              hãy sao lưu trước khi xóa bộ nhớ.
            </p>
            <div className="stacked-actions">
              <button
                className="button secondary"
                onClick={() => void exportBackup()}
              >
                <Download size={17} /> Xuất toàn bộ dữ liệu
              </button>
              <label className="button secondary file-button">
                <Upload size={17} /> Khôi phục từ bản sao lưu
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => {
                    restore(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            {pending && (
              <div className="feedback">
                <h3>Khôi phục bản sao lưu?</h3>
                <p>
                  {Object.keys(pending.state.saved).length} từ đã lưu ·{" "}
                  {pending.state.events.length} sự kiện. Thao tác này sẽ thay thế dữ
                  liệu hiện tại. Xuất dữ liệu hiện tại trước nếu cần giữ lại.
                </p>
                <div className="row">
                  <button
                    className="button"
                    onClick={() => {
                      try {
                        if (!restoreLearningBackup(pending, saved => update(() => saved))) return;
                        const profile = pending.state.profile;
                        if (JSON.stringify(profile.reminder) !== JSON.stringify(state.profile.reminder)) device()?.configureReminder?.(false, "19:00", "22:00");
                        setName(profile.name); setGoal(profile.goal); setLevel(profile.level); setTheme(profile.theme);
                        refreshPreferences(n => n + 1); setPending(null);
                        const session=pending.state.vocabulary?.session;
                        if (session) try { writeStudyDraft(session,session.answer); } catch { /* The restored session still holds its last answer. */ }
                        notice("Đã khôi phục dữ liệu và hồ sơ học tập.");
                      } catch (error) { notice(`Không khôi phục được bản sao. ${String(error)}`); }
                    }}
                  >
                    Thay thế bằng bản sao lưu
                  </button>
                  <button
                    className="button secondary"
                    onClick={() => setPending(null)}
                  >
                    Hủy
                  </button>
                </div>
              </div>
            )}
            <p className="small muted">Sách EPUB và vị trí đọc có bản sao riêng. Tệp media và bản ghi âm được quản lý trong từng thư viện.</p>
            <button className="text-button" aria-expanded={showBookBackup} onClick={()=>setShowBookBackup(!showBookBackup)}>Sao lưu thư viện sách</button>
            {showBookBackup&&<div className="stacked-actions"><button className="button secondary" onClick={async()=>{try{const text=JSON.stringify(await exportBookLibrary());if(text.length>64*1024*1024)throw Error("Thư viện vượt giới hạn bản sao 64 MiB.");await downloadBinary("englishflow-books.json",new Blob([text],{type:"application/json"}));}catch(error){notice(String(error));}}}><Download size={17}/>Xuất sách và vị trí đọc</button><label className="button secondary file-button"><Upload size={17}/>Nhập bản sao sách<input type="file" accept=".json,application/json" onChange={e=>{void restoreBooks(e.target.files?.[0]);e.target.value="";}}/></label></div>}
          </section>
          <section className="panel ai-settings">
            <h3>Gia sư AI chưa được cấu hình</h3>
            <p>
              Chưa có máy chủ và thông tin nhà cung cấp. Bạn vẫn có thể sử dụng
              mọi bài học, từ điển và ôn tập. Không nhập API key vào ứng dụng
              này.
            </p>
          </section>
          <section className="panel danger-zone">
            <h3>Bắt đầu một hành trình mới</h3>
            <p>
              Xóa từ đã lưu, lịch sử, bộ từ cá nhân và tùy chỉnh trên trình
              duyệt này.
            </p>
            {deleting ? (
              <div>
                <label className="field">
                  Nhập XÓA để xác nhận
                  <input
                    aria-label="Xác nhận xóa"
                    value={deleteText}
                    onChange={(e) => setDeleteText(e.target.value)}
                  />
                </label>
                <div className="row">
                  <button
                    className="button danger"
                    disabled={deleteText !== "XÓA"}
                    onClick={() => {
                      if (update(initialState)) {
                        device()?.configureReminder?.(false, "19:00", "22:00");
                        refreshPreferences(n=>n+1);
                        setName("Bạn");
                        setGoal(15);
                        setLevel("B1");
                        setTheme("light");
                        setDeleting(false);
                        setDeleteText("");
                        notice("Đã xóa dữ liệu học tập và tạo hồ sơ mới.");
                      }
                    }}
                  >
                    Xóa vĩnh viễn trên thiết bị
                  </button>
                  <button
                    className="button secondary"
                    onClick={() => setDeleting(false)}
                  >
                    Hủy
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="text-button error-text"
                onClick={() => setDeleting(true)}
              >
                <Trash2 size={16} /> Xóa dữ liệu học tập
              </button>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
