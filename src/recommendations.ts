import type { AppState, Level } from "./model.ts";

/** Stable daily rotation after learner-fit and interrupted-content priorities. */
export function recommend<T extends { id:string; level:Level; topic:string }>(items:T[], state:AppState, now=Date.now()) {
  const levels=["A1","A2","B1","B2"], day=Math.floor(now/86400000), finished=new Set(state.events.filter(e=>e.total && e.score!==undefined).map(e=>e.target));
  const goal = state.profile.certificate;
  const score=(a:T)=> {
    const topic=a.topic.toLocaleLowerCase("vi");
    const relevant=goal==="TOEIC" ? /công việc|kinh doanh|du lịch|work|business|travel/u.test(topic) : goal==="IELTS" && /giáo dục|khoa học|xã hội|môi trường|education|science|nature|society/u.test(topic);
    return (Object.hasOwn(state.reading,a.id)||state.media[a.id]>0 ? 8:0) + (state.profile.interests?.includes(a.topic) ? 5:0) + (relevant?3:0) - Math.abs(levels.indexOf(a.level)-levels.indexOf(state.profile.level))*3 - (finished.has(a.id)?12:0);
  };
  return items.map((a,i)=>({a,i})).sort((a,b)=>score(b.a)-score(a.a)||((a.i+day)%items.length)-((b.i+day)%items.length)).map(x=>x.a);
}
