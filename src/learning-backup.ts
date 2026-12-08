import { validateState, validateWord } from "./domain.ts";
import { exportIeltsStorage, importIeltsStorage, validateIeltsStorage } from "./ielts-exam.ts";
import { exportVideoPractice, restoreVideoPractice, validateVideoState } from "./video-practice.ts";
import type { AppState } from "./model.ts";

const draftPrefix="englishflow.collection-draft.";
function readCollectionDrafts() {
  const drafts:Record<string,string>={};
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(key?.startsWith(draftPrefix))drafts[key]=localStorage.getItem(key)!;
  }
  return drafts;
}

function validateCollectionDrafts(value:unknown):Record<string,string> {
  if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).length>150||JSON.stringify(value).length>4_000_000)throw Error("Bản sao nháp bộ từ không hợp lệ.");
  for(const [key,text] of Object.entries(value)){
    if(!key.startsWith(draftPrefix)||key.length>140||typeof text!=="string"||text.length>1_000_000)throw Error("Khóa bản nháp không hợp lệ.");
    const d=JSON.parse(text);
    if(!d||typeof d.name!=="string"||d.name.length>80||typeof d.text!=="string"||d.text.length>500000||typeof d.reviewedText!=="string"||d.reviewedText.length>500000||d.rows!==null&&(!Array.isArray(d.rows)||d.rows.length>100||!d.rows.every((row:{word?:unknown})=>validateWord(row?.word))))throw Error("Nội dung bản nháp không hợp lệ.");
  }
  return value as Record<string,string>;
}

export function serializeLearningBackup(state: AppState) {
  return JSON.stringify({
    ...state,
    englishFlowExtensions: { version: 1, ielts: exportIeltsStorage(), video: exportVideoPractice(), collectionDrafts:validateCollectionDrafts(readCollectionDrafts()) },
  });
}

export function parseLearningBackup(text: string) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw Error("Bản sao lưu không hợp lệ.");
  const { englishFlowExtensions: extras, ...rawState } = parsed;
  const state = validateState(rawState);
  if (JSON.stringify(state).length > 8_000_000) throw Error("Dữ liệu học trong bản sao lưu vượt giới hạn 8 triệu ký tự.");
  if (extras === undefined) return { state };
  if (extras?.version !== 1 || !validateVideoState(extras.video)) throw Error("Bản sao phiên học mở rộng không hợp lệ.");
  return { state, extras: { ielts: validateIeltsStorage(extras.ielts), video: extras.video, collectionDrafts:extras.collectionDrafts===undefined?undefined:validateCollectionDrafts(extras.collectionDrafts) } };
}

export function restoreLearningBackup(backup: ReturnType<typeof parseLearningBackup>, save: (state: AppState) => boolean) {
  if (!backup.extras) return save(backup.state);
  const priorIelts = exportIeltsStorage();
  const priorVideo = exportVideoPractice();
  const priorDrafts = readCollectionDrafts();
  const touched: string[] = [];
  let changedIelts = false, changedVideo = false;
  const rollback=()=>{
    for(const key of touched){if(priorDrafts[key]===undefined)localStorage.removeItem(key);else localStorage.setItem(key,priorDrafts[key]);}
    if(changedVideo)restoreVideoPractice(priorVideo);
    if(changedIelts)importIeltsStorage(priorIelts);
  };
  try {
    importIeltsStorage(backup.extras.ielts);
    changedIelts = true;
    restoreVideoPractice(backup.extras.video);
    changedVideo = true;
    for(const [key,draft] of Object.entries(backup.extras.collectionDrafts??{})){localStorage.setItem(key,draft);touched.push(key);}
    if (save(backup.state)) return true;
  } catch (error) {
    rollback();
    throw error;
  }
  rollback();
  return false;
}
