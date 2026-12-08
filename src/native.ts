declare global {
  interface Window {
    EnglishFlowDevice?: {
      readState?(): string;
      readDraft?(): string;
      saveDraft?(json: string): boolean;
      saveState?(json: string): boolean;
      speak(text: string): boolean;
      speakAccent?(text: string, accent: string): boolean;
      download(name: string, text: string): boolean;
      beginBinary?(name:string):boolean;
      writeBinary?(base64:string):boolean;
      finishBinary?():boolean;
      cancelBinary?():void;
      record(): void;
      stopRecording(): void;
      playRecording(): void;
      stopAudio(): void;
      assessPronunciation?(text: string, requestId: string): void;
      cancelAssessment?(): void;
      configureReminder?(enabled:boolean,time:string,end:string):boolean;
      reminderStatus?():string;
      updateVocabularyWidget?(json:string):boolean;
    };
    englishFlowBack?: () => boolean;
  }
}
export const device = () => window.EnglishFlowDevice;
export async function downloadBinary(name:string,blob:Blob) {
  const bridge=device();
  if(bridge){
    if(!bridge.beginBinary?.(name))throw Error("Không bắt đầu được xuất gói. Hãy lưu hoặc hủy tệp đang xuất trước.");
    try{
      for(let offset=0;offset<blob.size;offset+=32768){const bytes=new Uint8Array(await blob.slice(offset,offset+32768).arrayBuffer());let binary="";for(const b of bytes)binary+=String.fromCharCode(b);if(!bridge.writeBinary?.(btoa(binary)))throw Error("Không ghi được gói. Hãy kiểm tra dung lượng.");}
      if(!bridge.finishBinary?.())throw Error("Không mở được trình lưu tệp.");
    }catch(error){bridge.cancelBinary?.();throw error;}
    return;
  }
  const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
