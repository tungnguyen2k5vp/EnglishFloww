import { useEffect, useState } from "react";
import { dictionaryService, searchDictionary } from "./dictionary-service";
import type { Word } from "./model";

export function useDictionarySearch(dictionary:Word[],query:string) {
  const [remote,setRemote]=useState<Word[]>([]),[loading,setLoading]=useState(false),[error,setError]=useState(""),[retry,setRetry]=useState(0);
  useEffect(()=>{
    let active=true;setRemote([]);setError("");
    if(query.trim().length<2){setLoading(false);return;}
    setLoading(true);
    const timer=setTimeout(()=>{searchDictionary(query).then(rows=>{if(active)setRemote(rows);}).catch(()=>{if(active)setError("Không mở được dữ liệu từ điển. Hãy thử lại.");}).finally(()=>{if(active)setLoading(false);});},200);
    return()=>{active=false;clearTimeout(timer);};
  },[query,retry]);
  const local=query.trim()?dictionaryService.search(dictionary,query):dictionary.slice(0,12);
  return {results:[...new Map([...remote,...local].map(w=>[w.id,w])).values()],loading,error,retry:()=>setRetry(n=>n+1)};
}
