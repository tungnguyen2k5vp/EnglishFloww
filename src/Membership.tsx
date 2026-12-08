import { useState } from "react";
import { BookOpen, Check, Gem, TicketPercent } from "lucide-react";
import { Sheet } from "./MobileDetails";
import type { Navigate } from "./MobileApp";

const plans = { PRO:["Đọc, nghe và xem nội dung ngoại tuyến", "Từ điển và ôn từ theo lịch", "Sách và tài liệu EPUB"], MASTER:["Các quyền lợi trong bản xem trước PRO", "Gia sư hội thoại khi có kết nối", "Luyện thi IELTS nhiều kỹ năng"] };
export function Membership({navigate}:{navigate:Navigate}) {
  const [plan,setPlan]=useState<keyof typeof plans>("PRO"),[period,setPeriod]=useState("1 năm"),[promo,setPromo]=useState(false),[code,setCode]=useState(""),[status,setStatus]=useState("");
  return <section className="membership-preview">
    <header className="learning-hero"><Gem size={33}/><h2>Gói EnglishFlow</h2><p>Bản xem trước quyền lợi. Các bài học hiện có vẫn mở cho bạn.</p></header>
    <div className="phone-chips">{Object.keys(plans).map(name=><button key={name} className={name===plan?"active":""} aria-pressed={name===plan} onClick={()=>setPlan(name as keyof typeof plans)}>{name}</button>)}</div>
    <fieldset><legend>Kỳ hạn xem trước</legend>{["3 tháng","1 năm"].map(value=><label key={value} className="checkbox"><input type="radio" name="period" value={value} checked={period===value} onChange={()=>setPeriod(value)}/>{value}</label>)}</fieldset>
    <h3>Quyền lợi {plan}</h3><ul>{plans[plan].map(text=><li key={text}><Check size={18}/>{text}</li>)}</ul>
    <button className="pack-action" onClick={()=>{setCode("");setStatus("");setPromo(true);}}><TicketPercent/>Kiểm tra mã ưu đãi</button><p className="muted">Thanh toán chưa mở trên bản này.</p>
    <button className="button full" onClick={()=>navigate("plan")}><BookOpen size={19}/>Tiếp tục kế hoạch học</button>
    {promo&&<Sheet title="Mã ưu đãi" onClose={()=>setPromo(false)}><form onSubmit={e=>{e.preventDefault();setStatus("Chưa kết nối hệ thống kiểm tra mã ưu đãi.");}}><label className="field">Nhập mã<input value={code} maxLength={60} onChange={e=>{setCode(e.target.value);setStatus("");}}/></label><button className="button full" disabled={!code.trim()}>Kiểm tra mã</button>{status&&<p role="status">{status}</p>}</form></Sheet>}
  </section>;
}
