import { useEffect, useRef, useState } from "react";
import { Bookmark, ExternalLink, Globe, Search } from "lucide-react";
import { TextLookup } from "./components";
import type { LookupHandler } from "./model";
import { device } from "./native";
import { useStore } from "./store";

const suggestions = [
  { title:"VOA Learning English", url:"https://learningenglish.voanews.com/" },
  { title:"Wikipedia · Coral reef", url:"https://en.wikipedia.org/wiki/Coral_reef" },
  { title:"Project Gutenberg", url:"https://www.gutenberg.org/" },
];
function publicUrl(input:string) {
  try {
    const url = new URL(input.trim());
    if(url.protocol==="https:"&&!url.username&&!url.password&&url.href.length<=1500)return url;
  } catch { /* Show the form validation message. */ }
  return null;
}

export function TranslationBrowser({onLookup}:{onLookup:LookupHandler}) {
  const {state,update}=useStore();
  const [url,setUrl]=useState(""),[active,setActive]=useState<URL|null>(null),[paste,setPaste]=useState(""),[paragraphs,setParagraphs]=useState<string[]>([]);
  const [title,setTitle]=useState(""),[error,setError]=useState(""),[loading,setLoading]=useState(false),[wiki,setWiki]=useState(false);
  const request=useRef<AbortController|null>(null);
  useEffect(()=>()=>request.current?.abort(),[]);
  const history=state.webLinks??[];
  const saved=!!history.find(row=>row.url===active?.href)?.saved;
  function remember(link:URL,name:string,saved?:boolean){
    update(s=>{const items=s.webLinks??[],old=items.find(x=>x.url===link.href);return {...s,webLinks:[{url:link.href,title:name.slice(0,150),at:Date.now(),saved:saved??old?.saved??false},...items.filter(x=>x.url!==link.href)].slice(0,80)};});
  }
  function open(value:string){
    const link=publicUrl(value);
    if(!link){setError("Nhập địa chỉ HTTPS hợp lệ.");return;}
    request.current?.abort();setLoading(false);setError("");setActive(link);setUrl(link.href);setTitle(link.hostname);setParagraphs([]);setWiki(false);remember(link,link.hostname);
  }
  async function importIntro(){
    if(!active||active.origin!=="https://en.wikipedia.org"||!active.pathname.startsWith("/wiki/")||device())return;
    let pageName:string;
    try{pageName=decodeURIComponent(active.pathname.slice(6)).slice(0,250);}catch{setError("Tên bài Wikipedia không hợp lệ.");return;}
    const query=new URLSearchParams({action:"query",format:"json",formatversion:"2",prop:"extracts",exintro:"1",explaintext:"1",exchars:"5000",redirects:"1",origin:"*",titles:pageName});
    const controller=new AbortController();request.current=controller;
    setLoading(true);setError("");
    try{
      const r=await fetch("https://en.wikipedia.org/w/api.php?"+query,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(9000)]),credentials:"omit",redirect:"error"});
      if(!r.ok||!r.body)throw Error();
      const reader=r.body.getReader(),decoder=new TextDecoder();let text="",size=0;
      try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>75000)throw Error();text+=decoder.decode(value,{stream:true});}}finally{await reader.cancel().catch(()=>{});}
      const page=JSON.parse(text+decoder.decode()).query?.pages?.[0];
      if(typeof page?.title!=="string"||typeof page.extract!=="string"||!page.extract.trim())throw Error();
      if(controller.signal.aborted)return;
      setTitle(page.title.slice(0,150));setParagraphs(page.extract.slice(0,5500).split(/\n+/u).filter((p:string)=>p.trim()));setWiki(true);remember(active,page.title);
    }catch{if(!controller.signal.aborted)setError("Chưa tải được phần giới thiệu. Bạn có thể mở nguồn hoặc dán đoạn văn cần tra.");}
    finally{if(request.current===controller){request.current=null;setLoading(false);}}
  }
  return <section className="translation-browser">
    <form className="phone-search" onSubmit={e=>{e.preventDefault();open(url);}}><Globe size={20}/><input aria-label="Địa chỉ trang web" type="url" maxLength={1500} placeholder="https://…" value={url} onChange={e=>setUrl(e.target.value)}/><button aria-label="Mở địa chỉ"><Search size={19}/></button></form>
    {error&&<p role="alert">{error}</p>}
    {!active&&<><h2>Nguồn đọc gợi ý</h2><div className="phone-list">{suggestions.map(source=><button key={source.url} onClick={()=>open(source.url)}><Globe size={21}/><span><strong>{source.title}</strong><small>{new URL(source.url).hostname}</small></span></button>)}</div></>}
    {active&&<div className="row between"><a className="text-button" href={active.href} target={device()?undefined:"_blank"} rel="noopener noreferrer">Mở trang gốc<ExternalLink size={16}/></a><button className="icon-button" aria-label={saved?"Bỏ dấu trang":"Đánh dấu trang"} aria-pressed={saved} onClick={()=>remember(active,title,!saved)}><Bookmark fill={saved?"currentColor":"none"}/></button></div>}
    {!!active&&!device()&&active.origin==="https://en.wikipedia.org"&&active.pathname.startsWith("/wiki/")&&<button className="button secondary" disabled={loading} onClick={()=>void importIntro()}>{loading?"Đang tải giới thiệu…":"Đọc giới thiệu Wikipedia"}</button>}
    <details open={!paragraphs.length && !!active} className="browser-paste"><summary>Dán văn bản để tra từ</summary><form onSubmit={e=>{e.preventDefault();if(!paste.trim())return;setParagraphs(paste.trim().split(/\n\s*\n/u).filter(Boolean).slice(0,100));setTitle(active?.hostname??"Đoạn văn của bạn");setWiki(false);}}><label className="field">Đoạn tiếng Anh<textarea rows={5} maxLength={15000} value={paste} onChange={e=>setPaste(e.target.value)}/></label><button className="button" disabled={!paste.trim()}>Đọc và tra từ</button></form></details>
    {!!paragraphs.length&&<article className="translation-excerpt"><h2>{title}</h2>{paragraphs.map((p,i)=><p key={i} lang="en"><TextLookup text={p} onLookup={onLookup} context={{kind:"article",id:`web-${i}-${active?.hostname??"paste"}`.slice(0,100),title,en:p.slice(0,5000),position:i}}/></p>)}{wiki&&<p className="muted">Phần giới thiệu Wikipedia · <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noreferrer">CC BY-SA 4.0</a>. Mở trang gốc để xem lịch sử và tác giả.</p>}</article>}
    {!!history.length&&<details className="browser-paste"><summary>Lịch sử và dấu trang</summary><div className="phone-list">{[...history].sort((a,b)=>Number(b.saved)-Number(a.saved)).map(row=><button key={row.url} onClick={()=>open(row.url)}>{row.saved?<Bookmark size={20}/>:<Globe size={20}/>}<span><strong>{row.title}</strong><small>{new Date(row.at).toLocaleDateString("vi-VN")}</small></span></button>)}</div><button className="text-button" onClick={()=>update(s=>({...s,webLinks:s.webLinks?.filter(row=>row.saved)}))}>Xóa lịch sử chưa đánh dấu</button></details>}
  </section>;
}
