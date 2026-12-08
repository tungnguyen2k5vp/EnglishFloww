import { validateWord } from "./domain.ts";
import type { Word } from "./model.ts";

const prefix = "EF1.";
const maxSize = 500_000;

export function collectionPayload(name: string, words: Word[]) {
  if (!words.length || words.length > 100) throw Error("Chia sẻ tối đa 100 từ trong một bộ.");
  const text = JSON.stringify({ format: "englishflow-collection-1", name, words });
  if (text.length > maxSize) throw Error("Bộ từ vượt giới hạn chia sẻ.");
  return text;
}

export function shareCode(text: string) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let offset=0;offset<bytes.length;offset+=8192) binary += String.fromCharCode(...bytes.subarray(offset,offset+8192));
  const code = prefix+btoa(binary).replaceAll("+","-").replaceAll("/","_").replace(/=+$/u, "");
  if (code.length > maxSize) throw Error("Mã quá dài. Hãy chia sẻ tệp JSON.");
  return code;
}

export function readSharedCollection(input: string): { name:string; words:Word[] } {
  const text=input.trim();
  if (text.length>maxSize) throw Error("Bộ từ vượt giới hạn 500.000 ký tự.");
  let payload=text;
  if (text.startsWith(prefix)) {
    try {
      const encoded=text.slice(prefix.length);
      if (!/^[A-Za-z0-9_-]+$/u.test(encoded)) throw Error();
      payload=new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(encoded.replaceAll("-","+").replaceAll("_","/")), c=>c.charCodeAt(0)));
    } catch { throw Error("Mã chia sẻ không đọc được. Kiểm tra đã sao chép đủ ký tự."); }
  }
  let data;
  try { data=JSON.parse(payload); } catch { throw Error("Nhập mã chia sẻ EF1 hoặc nội dung tệp JSON EnglishFlow."); }
  if (data?.format!=="englishflow-collection-1" || typeof data.name!=="string" || !data.name.trim() || !Array.isArray(data.words) || !data.words.length || data.words.length>100 || !data.words.every(validateWord)) throw Error("Bộ từ chia sẻ không hợp lệ hoặc có trên 100 từ.");
  return {name:data.name.slice(0,80),words:data.words};
}
