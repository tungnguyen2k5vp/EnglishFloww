import { Bell, Check, ChevronRight } from "lucide-react";
import { useStore } from "./store";
import type { Navigate } from "./MobileApp";

export function Notifications({navigate}:{navigate:Navigate}){
  const {state,update}=useStore(),items=state.notifications??[];
  return <section className="notification-list"><div className="row between"><p>{items.filter(n=>!n.readAt).length} chưa đọc</p><button className="text-button" disabled={!items.some(n=>!n.readAt)} onClick={()=>update(s=>({...s,notifications:s.notifications?.map(n=>({...n,readAt:n.readAt??Date.now()}))}))}><Check size={16}/>Đọc tất cả</button></div>{items.map(n=><button key={n.id} className={n.readAt?"read":"unread"} onClick={()=>{if(update(s=>({...s,notifications:s.notifications?.map(item=>item.id===n.id?{...item,readAt:Date.now()}:item)})))navigate(n.link);}}><Bell size={23}/><span><strong>{n.title}</strong><small>{new Date(n.at).toLocaleString("vi-VN")}</small><p>{n.body}</p></span><ChevronRight size={18}/></button>)}{!items.length&&<div className="phone-empty"><Bell size={42}/><h2>Chưa có thông báo</h2><p>Bật nhắc học để nhận thông báo khi có từ đến hạn.</p><button className="button" onClick={()=>navigate("settings")}>Cài đặt nhắc học</button></div>}</section>;
}
