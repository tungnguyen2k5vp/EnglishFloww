import type { AppState } from "./model.ts";
import { vocabularyStats } from "./vocabulary-library.ts";

export function reminderNotification(state:AppState,now=Date.now()) {
  const r=state.profile.reminder;if(!r?.enabled)return state;
  const d=new Date(now),clock=d.toTimeString().slice(0,5),date=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const id="review-"+date;if(clock<r.time||clock>=r.end||state.notifications?.some(n=>n.id===id))return state;
  const due=vocabularyStats(state,now).due;if(!due)return state;
  return {...state,notifications:[{id,type:"review" as const,title:"Đến giờ ôn từ vựng",body:`Bạn có ${due} từ đến hạn. Ôn một lượt để giữ nhịp học.`,at:now,link:"review" as const},...(state.notifications??[])].slice(0,200)};
}
