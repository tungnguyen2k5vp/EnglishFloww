import { useEffect, useRef, useState } from "react";
import { exportPersonalPhotos, installMediaPack, installedMediaPacks } from "./content-media";
import { inspectPack, type PackManifest } from "./media-pack";
import { useStore } from "./store";
import { downloadBinary } from "./native";
import published from "../public/content/media-packs.json";

export function MediaPacks(){
  const {state,notice}=useStore(),[pending,setPending]=useState<{file:File;manifest:PackManifest}|null>(null),[packs,setPacks]=useState<PackManifest[]>([]),[progress,setProgress]=useState<number|null>(null),[error,setError]=useState("");
  const controller=useRef<AbortController>();
  useEffect(()=>{installedMediaPacks().then(setPacks).catch(()=>setError("Không mở được kho học liệu. Hãy kiểm tra quyền lưu trữ trình duyệt."));return()=>controller.current?.abort();},[]);
  async function install(){if(!pending)return;const abort=new AbortController();controller.current=abort;setError("");setProgress(0);try{await installMediaPack(pending.file,abort.signal,setProgress);setPacks(await installedMediaPacks());setPending(null);notice("Đã cài gói. Ảnh và audio dùng được khi mất mạng.");}catch(e){setError(abort.signal.aborted?"Đã hủy cài gói. Các gói cũ được giữ nguyên.":e instanceof Error?e.message:"Không cài được gói.");}finally{setProgress(null);}}
  return <section className="panel media-packs"><h2>Học liệu ngoại tuyến</h2><p>Bộ khởi đầu có sẵn trong ứng dụng Android. Nhập tệp .efpack để thêm ảnh/audio trên thiết bị này. Tiến độ học nằm trong bản sao lưu dữ liệu riêng.</p>
    <details><summary>Các gói học liệu của phiên bản này</summary><ul>{published.packs.map(p=><li key={p.id}><strong>{p.title}</strong><p style={{overflowWrap:"anywhere"}}>{p.file} · {(p.bytes/1048576).toFixed(1)} MB</p></li>)}</ul><p>Chép tệp gói đi kèm bản phát hành vào điện thoại, rồi chọn tệp ở bên dưới.</p></details>
    <label className="field">Chọn gói học liệu<input type="file" accept=".efpack,application/octet-stream" disabled={progress!==null} onChange={async e=>{const file=e.target.files?.[0];e.currentTarget.value="";if(!file)return;setError("");setPending(null);try{const {manifest}=await inspectPack(file);setPending({file,manifest});}catch(error){setError(error instanceof Error?error.message:"Gói không hợp lệ.");}}}/></label>
    {pending&&<div><h3>{pending.manifest.title}</h3><p>Phiên bản {pending.manifest.version} · {pending.manifest.files.length} tệp · {(pending.file.size/1048576).toFixed(1)} MB</p><p>Kiểm tra toàn bộ SHA-256 trước khi cài. Ảnh và lịch ôn cá nhân được giữ.</p><button className="button" disabled={progress!==null} onClick={()=>void install()}>Kiểm tra và cài gói</button></div>}
    {progress!==null&&<div role="status"><progress aria-label="Cài gói học liệu" value={progress} max={100}/><p>{progress}% · Đang kiểm tra và cài</p><button className="text-button" onClick={()=>controller.current?.abort()}>Hủy</button></div>}
    {error&&<p role="alert">{error}</p>}
    {packs.length>0&&<ul>{packs.map(p=><li key={p.id}>{p.title} · v{p.version} · {p.files.length} tệp</li>)}</ul>}
    <button className="button secondary" disabled={progress!==null} onClick={async()=>{try{const ids=[...state.customWords.map(w=>w.image?.assetId),...Object.values(state.wordEdits??{}).map(w=>w.image?.assetId)].filter((id):id is string=>!!id);const blob=await exportPersonalPhotos(ids);await downloadBinary("EnglishFlow-personal-photos.efpack",blob);notice("Đã chuẩn bị gói ảnh. Giữ kèm bản sao lưu dữ liệu khi đổi máy.");}catch(e){setError(e instanceof Error?e.message:"Không xuất được ảnh.");}}}>Xuất ảnh từ vựng cá nhân</button>
  </section>;
}
