import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { articles, mediaLessons } from "./data";
import { useStore } from "./store";
import { device } from "./native";

export function LearningPreferences(){
  const {state,update,notice}=useStore();
  const [certificate,setCertificate]=useState(state.profile.certificate??"General"),[language,setLanguage]=useState(state.profile.nativeLanguage??"vi"),[interests,setInterests]=useState(state.profile.interests??[]);
  const [reminder,setReminder]=useState(state.profile.reminder??{enabled:false,time:"19:00",end:"22:00"}),[status,setStatus]=useState("");
  const topics=[...new Set([...articles,...mediaLessons].map(a=>a.topic))];
  useEffect(()=>{
    const read=()=>{try{const s=JSON.parse(device()?.reminderStatus?.()??"null");if(s)setStatus(s.message??(s.scheduled?"Đã đặt lịch nhắc trên Android.":s.permission==="denied"?"Chưa có quyền thông báo. Bật trong Cài đặt Android rồi thử lại.":"Chưa có lịch nhắc Android."));}catch{setStatus("Chưa đọc được trạng thái nhắc học.");}};
    const result=(e:Event)=>{const d=(e as CustomEvent).detail;if(d){setStatus(d.message??(d.scheduled?"Đã đặt lịch nhắc trên Android.":"Chưa đặt được lịch nhắc."));if(d.permission==="denied"||d.permission==="blocked"){setReminder(r=>({...r,enabled:false}));update(s=>({...s,profile:{...s.profile,reminder:{...s.profile.reminder??{time:"19:00",end:"22:00"},enabled:false}}}));}}};
    read();window.addEventListener("ef-reminder",result);window.addEventListener("focus",read);
    return()=>{window.removeEventListener("ef-reminder",result);window.removeEventListener("focus",read);};
  },[]);
  return <form className="panel learning-preferences" onSubmit={e=>{e.preventDefault();if(reminder.time>=reminder.end){notice("Giờ bắt đầu cần trước giờ kết thúc trong ngày.");return;}if(update(s=>({...s,profile:{...s.profile,certificate,nativeLanguage:language,interests,reminder}}))){if(device()?.configureReminder){if(!device()!.configureReminder!(reminder.enabled,reminder.time,reminder.end))setStatus("Không đặt được lịch. Kiểm tra quyền và thử lại.");}else setStatus(reminder.enabled?"Nhắc trong ứng dụng khi bạn mở trang trong khung giờ đã chọn. Bản web chưa nhắc khi đóng ứng dụng.":"Đã tắt nhắc học.");notice("Đã lưu mục tiêu và nội dung bạn quan tâm.");}}}>
    <h2>Mục tiêu và sở thích</h2><label className="field">Mục tiêu tiếng Anh<select value={certificate} onChange={e=>setCertificate(e.target.value as typeof certificate)}><option value="General">Giao tiếp và học tập</option><option>TOEIC</option><option>IELTS</option></select></label>
    <label className="field">Ngôn ngữ giải thích ưu tiên<select value={language} onChange={e=>setLanguage(e.target.value as typeof language)}><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label>
    <fieldset><legend>Chủ đề muốn học</legend><div className="preference-topics">{topics.map(t=><label key={t}><input type="checkbox" checked={interests.includes(t)} onChange={e=>setInterests(e.target.checked?[...interests,t]:interests.filter(x=>x!==t))}/>{t}</label>)}</div></fieldset>
    <label className="checkbox"><input type="checkbox" checked={reminder.enabled} onChange={e=>setReminder({...reminder,enabled:e.target.checked})}/>Nhắc ôn từ mỗi ngày</label>
    <div className="library-filters"><label className="field">Từ giờ<input type="time" required value={reminder.time} onChange={e=>setReminder({...reminder,time:e.target.value})}/></label><label className="field">Đến giờ<input type="time" required value={reminder.end} onChange={e=>setReminder({...reminder,end:e.target.value})}/></label></div>
    <p className="small muted">Android nhắc gần đầu khung giờ; chế độ tiết kiệm pin có thể làm trễ thông báo. Bạn có thể thêm widget EnglishFlow trong danh sách widget của màn hình chính Android.</p>
    {status&&<p role="status">{status}</p>}<button className="button"><Check size={17}/>Lưu mục tiêu và nhắc học</button>
  </form>;
}
