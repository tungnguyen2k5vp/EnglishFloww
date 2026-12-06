import { useEffect, useState } from "react";
import { BookA, Check, Search } from "lucide-react";
import { libraryPacks } from "./open-content-data";
import { ContentPhoto } from "./ContentPhoto";
import { useStore } from "./store";
import { normalize } from "./domain";

const stages:Record<string,string>={A1:"Mới bắt đầu",A2:"Nền tảng",B1:"Củng cố",B2:"Nâng cao"};
export function PackCatalog({onOpen,initialExam}:{onOpen:(id:string)=>void;initialExam?:string|null}) {
  const {state}=useStore();
  const [filters,setFilters]=useState(()=>{try{const prior=JSON.parse(sessionStorage.getItem("englishflow.catalog-filter")??"{}"),changed=!!initialExam&&prior.exam!==initialExam;return {exam:initialExam??prior.exam??"all",level:changed?"":prior.level??"",query:changed?"":prior.query??""};}catch{return {exam:initialExam??"all",level:"",query:""};}});
  useEffect(()=>{try{sessionStorage.setItem("englishflow.catalog-filter",JSON.stringify(filters));}catch{/* Filtering remains available without optional storage. */}},[filters]);
  const {exam,level,query}=filters;
  const owned=new Set(state.collections.map(c=>c.id));
  const list=(exam==="mine"?state.collections:libraryPacks).filter(p=>(!level||p.level===level)&&(exam==="all"||exam==="mine"||exam==="general"&&!p.exam||p.exam===exam)&&normalize(p.name+" "+p.topic).includes(normalize(query)));
  return <section className="pack-catalog">
    <h2>Kho từ theo mục tiêu</h2>
    <p>Chọn bộ, xem trước và thêm vào thư viện. Mỗi nghĩa dùng chung một lịch ôn.</p>
    <div className="catalog-tracks" role="group" aria-label="Mục tiêu từ vựng">{[["all","Tất cả"],["TOEIC","TOEIC"],["IELTS","IELTS"],["general","Chủ đề"],["mine","Của bạn"]].map(([id,label])=><button key={id} aria-pressed={exam===id} onClick={()=>setFilters({...filters,exam:id,level:""})}>{label}</button>)}</div>
    <div className="catalog-filters"><label className="phone-search"><Search size={20}/><input aria-label="Tìm bộ từ vựng" placeholder="Tìm tên bộ hoặc chủ đề" value={query} maxLength={100} onChange={e=>setFilters({...filters,query:e.target.value})}/></label><label className="field">Trình độ<select aria-label="Trình độ bộ từ" value={level} onChange={e=>setFilters({...filters,level:e.target.value})}><option value="">Tất cả trình độ</option>{Object.entries(stages).map(([id,label])=><option key={id} value={id}>{id} · {label}</option>)}</select></label></div>
    {(exam==="TOEIC"||exam==="IELTS")&&<p className="catalog-note">Lộ trình {exam}: A2 nền tảng → B1 củng cố → B2 nâng cao. Phân cấp do EnglishFlow biên tập, không quy đổi thành điểm thi.</p>}
    <p className="catalog-count" role="status">{list.length} bộ · {list.reduce((n,p)=>n+p.wordIds.length,0)} lượt từ</p>
    {["A1","A2","B1","B2"].map(tier=>{const packs=list.filter(p=>p.level===tier);return packs.length?<section className="catalog-level" key={tier}><h3>{tier} · {stages[tier]}</h3><div className="catalog-pack-grid">{packs.map(p=><button className="pack-card" key={p.id} onClick={()=>onOpen(p.id)}>{p.image&&!p.exam?<ContentPhoto image={p.image}/>:<span className="catalog-pack-cover"><BookA size={32}/><span>{p.exam??p.topic}</span><b>{p.level}</b></span>}<strong>{p.name}</strong><span>{p.wordIds.length} từ · {p.level}</span>{owned.has(p.id)&&<span className="catalog-owned"><Check size={15}/>Đã thêm</span>}</button>)}</div></section>:null;})}
    {!list.length&&<div className="empty"><h3>Chưa có bộ phù hợp</h3><p>Thử mục tiêu hoặc trình độ khác.</p><button className="text-button" onClick={()=>setFilters({exam:"all",level:"",query:""})}>Xóa bộ lọc</button></div>}
  </section>;
}
