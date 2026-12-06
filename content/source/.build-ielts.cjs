const fs = require('node:fs');
const packs = [];
function add(id, topic, level, stage, rows) {
  const words = rows.trim().split('\n').map(line => {
    const [term,pos,meaning,definition,example,exampleVi,phrases] = line.split('|');
    if (!phrases) throw Error(line);
    const sense = term === 'platform' && id === 'b2-technology-global' ? '-digital' : '';
    return {key:`ielts-${term.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${pos}${sense}`,term,pos,level,meaning,definition,example,exampleVi,collocations:phrases.split(';')};
  });
  if(words.length!==50) throw Error(`${id}: ${words.length}`);
  packs.push({id:`ef-ielts-${id}`,name:`IELTS · ${stage} ${level} · ${topic}`,topic,level,stage,description:`50 từ vựng ${topic.toLowerCase()} để xây dựng nền tảng học IELTS ở mức ${level}. Nội dung Anh–Việt do EnglishFlow biên soạn; không phải đề thi hay chứng nhận band IELTS.`,words});
}
function save(){
 const seen=new Set();
 for(const p of packs) for(const w of p.words){const k=w.term.toLowerCase()+'|'+w.pos+'|'+w.meaning.toLowerCase();if(seen.has(k))throw Error(k);seen.add(k);}
 fs.writeFileSync(__dirname+'/exam-ielts.json',JSON.stringify({version:1,exam:'IELTS',author:'EnglishFlow (AI-assisted)',license:'CC BY 4.0',packs},null,2)+'\n','utf8');
}
module.exports={add,save};
