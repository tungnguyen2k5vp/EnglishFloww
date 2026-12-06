import { useState } from "react";
import type { SenseImage, Word } from "./model";
import { photoAssets } from "./curated-content";
import { savePersonalPhoto, useMediaPath } from "./content-media";
import { useStore } from "./store";

export function ContentPhoto({ image, className="", test=false, credit=false }: { image?:SenseImage; className?:string; test?:boolean; credit?:boolean }) {
  const asset=image&&photoAssets.get(image.assetId), src=useMediaPath(image?.assetId,asset?.path), [broken,setBroken]=useState("");
  if(!image)return null;
  return <figure className={"content-photo "+className}>
    {src && broken!==src ? <img src={src} alt={test?"Ảnh ngữ cảnh của câu hỏi":image.alt} loading="lazy" decoding="async" width={asset?.width??640} height={asset?.height??480} onError={()=>setBroken(src)}/> : <div className="photo-pending" role="status">{image.assetId.startsWith("user-")?"Ảnh cá nhân chưa có trên thiết bị này. Chọn lại ảnh hoặc nhập gói sao lưu ảnh.":"Ảnh chưa có trên thiết bị. Nhập gói học liệu để xem ngoại tuyến."}</div>}
    {!test&&image.kind==="context"&&<figcaption>Ảnh ngữ cảnh{image.caption?" · "+image.caption:" · xem ví dụ để hiểu đúng nghĩa"}</figcaption>}
    {!test&&credit&&asset&&<details><summary>Nguồn ảnh</summary><a href={asset.sourcePage} target="_blank" rel="noreferrer">{asset.creator}</a> · <a href={asset.licenseUrl} target="_blank" rel="noreferrer">{asset.license}</a><p>{asset.changes}</p></details>}
  </figure>;
}
export function WordPhotoEditor({word,onChange}: {word:Word;onChange:(image:SenseImage)=>void}) {
  const {notice}=useStore(), [busy,setBusy]=useState(false);
  return <div className="word-photo-editor"><ContentPhoto image={word.image} credit/><label className="photo-picker">{word.image?"Thay ảnh của nghĩa này":"Thêm ảnh từ thiết bị"}<input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async e=>{const file=e.target.files?.[0];e.currentTarget.value="";if(!file)return;setBusy(true);try{const assetId=await savePersonalPhoto(file);onChange({assetId,alt:word.meaning,kind:"context"});}catch(error){notice(error instanceof Error?error.message:"Không lưu được ảnh.");}finally{setBusy(false);}}}/></label>{busy&&<p role="status">Đang lưu ảnh…</p>}{!word.image&&<small>Bạn vẫn có thể lưu và học từ khi chưa có ảnh.</small>}</div>;
}
