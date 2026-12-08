import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
try{
const context=await browser.newContext({viewport:{width:390,height:844},permissions:['microphone']});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
const base=process.env.IELTS_TEST_URL??'http://127.0.0.1:5178/mobile.html';
await page.goto(base+'#ielts/reading-roof');
await page.getByRole('button',{name:'Bắt đầu · 10 phút'}).click();
await page.getByRole('radio',{name:'False',exact:true}).check();
await page.getByRole('button',{name:'Đánh dấu',exact:true}).click();
await page.reload();await page.getByRole('button',{name:'Bảng câu hỏi'}).waitFor();
assert(await page.getByRole('radio',{name:'False',exact:true}).isChecked());
assert.equal(await page.getByRole('button',{name:'Đã đánh dấu',exact:true}).getAttribute('aria-pressed'),'true');
await page.getByRole('button',{name:'Bảng câu hỏi'}).click();
await page.screenshot({path:'artifacts/ielts-grid-390.png',fullPage:true});
await page.getByRole('button',{name:'Câu 2, chưa trả lời',exact:true}).click();
await page.locator('#ielts-answer').fill('growing medium');
await page.screenshot({path:'artifacts/ielts-question-390.png',fullPage:true});
await page.getByRole('button',{name:'Nộp bài',exact:true}).click();
await page.getByRole('button',{name:'Xác nhận nộp'}).click();
await page.getByRole('heading',{name:'Đã nộp bài'}).waitFor();
assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('englishflow.ielts.v1')).attempts.length),1);
await page.getByRole('button',{name:'Xem đáp án và lời giải'}).click();
await page.getByText('Đáp án:',{exact:false}).waitFor();
await page.getByRole('button',{name:'Về kết quả'}).click();
await page.getByRole('button',{name:'Làm lại với lượt mới'}).click();
assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('englishflow.ielts.v1')).attempts.length),2);
await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('englishflow.ielts.v1'));const a=s.attempts.at(-1);a.startedAt=Date.now()-700000;a.deadline=Date.now()-1000;localStorage.setItem('englishflow.ielts.v1',JSON.stringify(s));});
await page.reload();await page.getByRole('heading',{name:'Đã hết giờ và tự nộp'}).waitFor();
await page.goto(base+'#ielts/listening-ef2-listening-market');
await page.getByRole('button',{name:'Bắt đầu · 7 phút'}).click();
await page.locator('.ielts-audio audio').waitFor();
await page.locator('.ielts-audio audio').evaluate(async audio=>{await audio.play();audio.pause();});
assert.equal(await page.locator('.ielts-passage').getByText('On Saturday morning, Mai takes a small bag to the market.',{exact:false}).count(),0,'transcript hidden during attempt');
await page.getByRole('button',{name:'Bảng câu hỏi'}).click();
await page.getByRole('button',{name:'Câu 6, chưa trả lời',exact:true}).click();
await page.locator('#ielts-answer').fill('bridge');
await page.screenshot({path:'artifacts/ielts-listening-390.png',fullPage:true});
for(const paper of [1,2]){
 await page.goto(base+`#ielts/listening-full-${paper}`);
 assert.match(await page.locator('.ielts-exams').innerText(),/4 phần · 40 câu · 30 phút/);
 await page.getByRole('button',{name:'Bắt đầu · 30 phút'}).click();
 for(let part=1;part<=4;part++){
  if(part>1){
   await page.getByRole('button',{name:'Bảng câu hỏi'}).click();
   await page.getByRole('button',{name:`Câu ${(part-1)*10+1}, chưa trả lời`,exact:true}).click();
  }
  const player=page.locator('.ielts-audio audio');
  await player.waitFor();
  await page.waitForFunction(({paper,part})=>{const player=document.querySelector('.ielts-audio audio');return player?.currentSrc.endsWith(`listening-full-${paper}-part-${part}.mp3`)&&Number.isFinite(player.duration);},{paper,part});
  const duration=await player.evaluate(async audio=>{await audio.play();audio.pause();return audio.duration;});
  assert.ok(duration>=210&&duration<=450,`invalid duration for paper ${paper}, part ${part}: ${duration}`);
  assert.match(await page.locator('.ielts-passage').innerText(),/Transcript xuất hiện khi xem lại/);
 }
}
await page.goto(base+'#ielts/writing-academic-1');
await page.getByRole('button',{name:'Bắt đầu · 60 phút'}).click();
await page.locator('#ielts-answer').fill('The table compares transport use in a fictional town.');
await page.reload();await page.locator('#ielts-answer').waitFor();
assert.match(await page.locator('#ielts-answer').inputValue(),/table compares/);
await page.screenshot({path:'artifacts/ielts-writing-390.png',fullPage:true});
await page.goto(base+'#ielts/speaking-1');
await page.getByRole('button',{name:'Bắt đầu · 14 phút'}).click();
await page.getByRole('button',{name:'Ghi âm câu trả lời'}).click();
await page.getByText('Đang ghi âm.',{exact:false}).waitFor();
await page.waitForTimeout(600);
await page.getByRole('button',{name:'Dừng và lưu bản ghi'}).click();
await page.getByRole('link',{name:'Tải bản ghi về máy'}).waitFor();
await page.reload();await page.getByRole('link',{name:'Tải bản ghi về máy'}).waitFor();
for(const width of [360,430,1280]){
 await page.setViewportSize({width,height:900});
 await page.goto(base+'#ielts/reading-full-1');
 if(await page.getByRole('button',{name:'Bắt đầu · 60 phút'}).count())await page.getByRole('button',{name:'Bắt đầu · 60 phút'}).click();
 await page.getByRole('button',{name:'Bảng câu hỏi'}).waitFor();
 const dimensions=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));
 assert(dimensions.scroll<=dimensions.width,JSON.stringify(dimensions));
 await page.screenshot({path:`artifacts/ielts-full-${width}.png`,fullPage:true});
}
await page.setViewportSize({width:390,height:900});
await page.goto(base+'#ielts');
await page.getByRole('button',{name:'Mock Test · 4 kỹ năng'}).click();
const mock=page.getByRole('region',{name:'Tiến độ Mock Test'});
assert.match(await mock.innerText(),/164 phút/);
await mock.getByRole('button',{name:'Bắt đầu Mock Test'}).click();
for(const [skill,duration] of [['Listening',30],['Reading',60],['Writing',60],['Speaking',14]]){
 if(skill!=='Listening')await mock.getByRole('button',{name:`${skill} · ${duration} phút`}).click();
 await page.getByRole('button',{name:`Bắt đầu · ${duration} phút`}).click();
 if(skill==='Listening')await page.locator('#ielts-answer').fill('Hartwell');
 await page.getByRole('button',{name:'Nộp bài',exact:true}).click();
 await page.getByRole('button',{name:'Xác nhận nộp'}).click();
 await page.getByRole('button',{name:'Về Mock Test 4 kỹ năng'}).click();
}
assert.match(await mock.innerText(),/Đã nộp 4\/4 kỹ năng/);
assert.match(await mock.innerText(),/1\/40 câu đúng/);
assert.match(await mock.innerText(),/0\/40 câu đúng/);
await mock.getByRole('combobox').first().selectOption('8');
await page.reload();
assert.equal(await mock.getByRole('combobox').first().inputValue(),'8');
assert.match(await mock.innerText(),/Đã nộp 4\/4 kỹ năng/);
await page.screenshot({path:'artifacts/ielts-mock-390.png',fullPage:true});
assert.deepEqual(errors,[]);
console.log('IELTS UI passed: reload answers/flags, grid, review/retry, timeout, full Listening playback, Writing persistence, Speaking recording, four-skill mock completion and persisted self-assessment, responsive 360/390/430/1280.');
}finally{await browser.close();}
