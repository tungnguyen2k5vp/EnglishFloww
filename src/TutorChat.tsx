import { useEffect, useRef, useState } from "react";
import { BookA, BookOpen, ChevronRight, Headphones, History, MessageCircle, Plus, Send, Settings2, Square, Volume2 } from "lucide-react";
import { speak, stopSpeech } from "./components";
import { Sheet } from "./MobileDetails";
import type { Navigate } from "./MobileApp";
import type { AppState } from "./model";
import { device } from "./native";
import { useStore } from "./store";
import { collectionWords } from "./vocabulary-library";
import "./tutor-chat.css";

const personas = [{ name:"Linh", voice:"en-US", description:"Thực hành tiếng Anh Mỹ" }, { name:"An", voice:"en-GB", description:"Thực hành tiếng Anh Anh" }, { name:"Mai", voice:"en-US", description:"Thực hành tiếng Anh công việc" }] as const;
type Tutor = NonNullable<AppState["tutor"]>;
const defaults: Tutor = { persona:"Linh", translate:true, thread:"", conversations:[] };
const topics = ["Du lịch", "Công việc", "Đời sống", "Giáo dục", "Công nghệ"];

export function TutorChat({ navigate }: { navigate: Navigate }) {
  const { state, update, notice } = useStore();
  const tutor = state.tutor ?? defaults;
  const persona = personas.find(p=>p.name===tutor.persona) ?? personas[0];
  const conversation = tutor.conversations.find(c=>c.id===tutor.thread);
  const [availability,setAvailability] = useState<"checking"|"ready"|"offline">("checking");
  const [text,setText] = useState(""), [partial,setPartial] = useState(""), [busy,setBusy] = useState(false), [error,setError] = useState("");
  const [sheet,setSheet] = useState<"settings"|"history"|"scenario"|null>(null);
  const [topic,setTopic] = useState("Du lịch"),[context,setContext] = useState(""),[learner,setLearner] = useState(""),[teacher,setTeacher] = useState(""),[pack,setPack] = useState("");
  const request = useRef<AbortController|null>(null);
  const save = (fn:(t:Tutor)=>Tutor) => update(s=>({...s,tutor:fn(s.tutor??defaults)}));
  const check = async () => {
    if (device()) { setAvailability("offline"); return; }
    setAvailability("checking");
    try {
      const response=await fetch("/api/capabilities",{signal:AbortSignal.timeout(2500),cache:"no-store"});
      setAvailability(response.ok && (await response.json()).tutor ? "ready" : "offline");
    } catch { setAvailability("offline"); }
  };
  useEffect(()=>{void check();return()=>{request.current?.abort();stopSpeech();};},[]);
  const put = (c:Tutor["conversations"][number]) => save(t=>({...t,thread:c.id,conversations:[c,...t.conversations.filter(item=>item.id!==c.id)].slice(0,12)}));
  const newThread = (title:string,scenario:string) => put({id:crypto.randomUUID(),title,scenario,at:Date.now(),messages:[]});
  const last = conversation?.messages.at(-1);
  async function submit(retry = false) {
    if (busy || request.current || availability!=="ready" || (!retry && !text.trim()) || (retry && last?.role!=="user")) return;
    const content=text.trim();
    const current=conversation ?? {id:crypto.randomUUID(),title:content.slice(0,80),scenario:"",at:Date.now(),messages:[]};
    const next={...current,messages:(retry ? current.messages : [...current.messages,{role:"user" as const,content}]).slice(-23)};
    if (!put(next)) return;
    setText("");setError("");setPartial("");setBusy(true);
    const controller=new AbortController();request.current=controller;
    try {
      const reply=await fetch("/api/tutor",{method:"POST",headers:{"Content-Type":"application/json"},signal:controller.signal,body:JSON.stringify({persona:persona.name, language:state.profile.nativeLanguage??"vi",translate:tutor.translate, level:state.profile.level,scenario:next.scenario,messages:next.messages.map(m=>({...m,content:m.content.slice(0,2400)}))})});
      if(!reply.ok) throw Error((await reply.json().catch(()=>null))?.error??"Dịch vụ gia sư chưa sẵn sàng.");
      const stream=reply.body?.getReader();if(!stream)throw Error("Không đọc được phản hồi.");
      const decoder=new TextDecoder();let buffer="",answer="",done=false;
      while(true){
        const chunk=await stream.read();if(chunk.done)break;
        buffer+=decoder.decode(chunk.value,{stream:true});
        const lines=buffer.split("\n");buffer=lines.pop()??"";
        for(const line of lines){
          if(!line)continue;const row=JSON.parse(line);
          if(row.error)throw Error(row.error);
          if(typeof row.text==="string"){answer+=row.text;setPartial(answer);}
          if(row.done)done=true;
        }
      }
      if(!done||!answer.trim())throw Error("Phản hồi bị gián đoạn. Có thể gửi lại câu vừa nhập.");
      if(!put({...next,messages:[...next.messages,{role:"assistant",content:answer}]}))throw Error("Chưa lưu được phản hồi.");
    } catch(e){setError(controller.signal.aborted?"Đã dừng trả lời. Tin nhắn của bạn được giữ để gửi lại.":String(e instanceof Error?e.message:e));}
    finally{if(request.current===controller)request.current=null;setPartial("");setBusy(false);}
  }
  return <section className="tutor-chat">
    <div className="tutor-chat-tools"><button className="text-button" disabled={busy} onClick={()=>setSheet("settings")}><Settings2 size={18}/>{persona.name}</button><button className="icon-button" aria-label="Lịch sử hội thoại" disabled={busy} onClick={()=>setSheet("history")}><History size={21}/></button></div>
    <div className="tutor-greeting"><MessageCircle className="tutor-avatar" size={60}/><h2>{conversation?.title || `Học cùng ${persona.name}`}</h2><p aria-live="polite">{availability==="ready" ? "Gia sư cục bộ đã kết nối" : availability==="checking" ? "Đang kiểm tra gia sư…" : "Gia sư AI chưa kết nối trên thiết bị này"}</p></div>
    {!conversation?.messages.length && <div className="tutor-links">
      <button onClick={()=>navigate("speaking","topics")}><Headphones/>Luyện nói và nghe mẫu<ChevronRight size={18}/></button>
      <button onClick={()=>navigate("speaking","scenario")}><MessageCircle/>Hội thoại hướng dẫn ngoại tuyến<ChevronRight size={18}/></button>
      <button onClick={()=>navigate("dictionary")}><BookA/>Tra từ và học từ vựng<ChevronRight size={18}/></button>
      <button onClick={()=>navigate("grammar")}><BookOpen/>Ôn ngữ pháp<ChevronRight size={18}/></button>
    </div>}
    <div className="tutor-messages" aria-live="polite">{conversation?.messages.map((m,i)=><article key={i} className={m.role}><p>{m.content}</p>{m.role==="assistant"&&<button className="icon-button" aria-label="Đọc câu trả lời" onClick={()=>speak(m.content.slice(0,1000),notice,persona.voice)}><Volume2 size={19}/></button>}</article>)}{partial&&<article className="assistant"><p>{partial}</p></article>}</div>
    {error&&<p role="alert">{error}</p>}
    {availability==="ready"?<><div className="row between"><button className="text-button" disabled={busy} onClick={()=>setSheet("scenario")}><Plus size={18}/>Tạo tình huống</button>{last?.role==="user"&&!busy&&<button className="text-button" onClick={()=>void submit(true)}>Gửi lại</button>}</div><form className="tutor-compose" onSubmit={e=>{e.preventDefault();void submit();}}><label className="field"><span className="sr-only">Nhắn cho gia sư</span><textarea aria-label="Nhắn cho gia sư" placeholder="Write a message…" rows={2} maxLength={2400} value={text} onChange={e=>setText(e.target.value)} disabled={busy}/></label>{busy?<button type="button" className="button" onClick={()=>request.current?.abort()} aria-label="Dừng trả lời"><Square size={20}/></button>:<button className="button" disabled={!text.trim()} aria-label="Gửi tin nhắn"><Send size={20}/></button>}</form></>:!device()&&<button className="text-button" onClick={()=>void check()} disabled={availability==="checking"}>Kiểm tra kết nối</button>}
    {sheet==="settings"&&<Sheet title="Cài đặt gia sư" onClose={()=>setSheet(null)}><div className="phone-list">{personas.map(p=><button key={p.name} aria-pressed={p.name===tutor.persona} onClick={()=>{save(t=>({...t,persona:p.name}));setSheet(null);}}><UserAvatar/><span><strong>{p.name}</strong><small>{p.description}</small></span></button>)}</div><label className="checkbox"><input type="checkbox" checked={tutor.translate} onChange={e=>save(t=>({...t,translate:e.target.checked}))}/>Thêm bản dịch tiếng Việt</label><p className="muted">Ngôn ngữ giải thích được lấy từ mục tiêu và sở thích.</p></Sheet>}
    {sheet==="history"&&<Sheet title="Lịch sử hội thoại" onClose={()=>setSheet(null)}><button className="button" onClick={()=>{newThread("Cuộc hội thoại mới","");setError("");setSheet(null);}}>Hội thoại mới</button><div className="phone-list">{tutor.conversations.map(c=><button key={c.id} onClick={()=>{save(t=>({...t,thread:c.id}));setError("");setSheet(null);}}><MessageCircle size={20}/><span><strong>{c.title}</strong><small>{new Date(c.at).toLocaleDateString("vi-VN")} · {c.messages.length} tin nhắn</small></span></button>)}</div></Sheet>}
    {sheet==="scenario"&&<Sheet title="Tạo tình huống" onClose={()=>setSheet(null)}><form onSubmit={e=>{e.preventDefault();const terms=pack?collectionWords(state,pack).slice(0,12).map(w=>w.term):[];const brief=`Topic: ${topic}. Context: ${context}. Learner: ${learner}. Tutor: ${teacher}. ${terms.length?`Target vocabulary: ${terms.join(", ")}.`:""}`;if(newThread(topic,brief.slice(0,1000))){setError("");setText("Let's begin.");setSheet(null);}}}><label className="field">Chủ đề<select value={topic} onChange={e=>setTopic(e.target.value)}>{topics.map(t=><option key={t}>{t}</option>)}</select></label><label className="field">Bối cảnh<input required maxLength={240} value={context} onChange={e=>setContext(e.target.value)}/></label><label className="field">Vai của bạn<input required maxLength={80} value={learner} onChange={e=>setLearner(e.target.value)}/></label><label className="field">Vai của gia sư<input required maxLength={80} value={teacher} onChange={e=>setTeacher(e.target.value)}/></label><label className="field">Bộ từ luyện thêm<select value={pack} onChange={e=>setPack(e.target.value)}><option value="">Không chọn bộ từ</option>{state.collections.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button className="button full">Mở tình huống</button></form></Sheet>}
  </section>;
}

function UserAvatar(){return <MessageCircle size={21} aria-hidden="true"/>;}
