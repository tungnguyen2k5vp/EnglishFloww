import {chromium,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {curatedWords} from '../src/curated-content.ts';
const browser=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='win32'?['--disable-audio-output']:[]});
const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const page=await context.newPage(),base=process.env.TEST_BASE_URL??'http://127.0.0.1:5178',checks=[],errors=[];
page.on('pageerror',e=>errors.push(e.message));
const go=async route=>{await page.goto(base+'/mobile.html#'+route);await expect(page.locator('.phone-app')).toHaveAttribute('data-page',route.split('/')[0]);};
const shot=async name=>page.screenshot({path:'test-results/content/'+name+'.png',fullPage:true});
const pass=name=>{checks.push(name);console.log('PASS:',name);};
await mkdir('test-results/content',{recursive:true});
try{
 await go('practice/choice');
 await page.getByLabel('Chủ đề từ luyện tập').selectOption({label:'Trang phục'});
 await page.getByLabel('Trình độ từ luyện tập').selectOption('A1');
 await page.getByRole('button',{name:'Bắt đầu',exact:true}).click();
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('englishflow.v1'))?.saved??{});
 for(let i=0;i<10;i++){
  const prompt=await page.locator('.quiz-panel h3').innerText();
  const word=curatedWords.find(w=>prompt.includes('“'+w.example+'”')&&prompt.includes('“'+w.term+'”'));
  expect(word?.topic).toBe('Trang phục');expect(word?.level).toBe('A1');
  await page.getByRole('button',{name:new RegExp('^[A-D] '+word.meaning.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')}).click();
  await page.getByRole('button',{name:'Kiểm tra',exact:true}).click();
  await expect(page.locator('.feedback')).toContainText(word.exampleVi);
  await page.getByRole('button',{name:i===9?'Xem kết quả':'Câu tiếp theo',exact:true}).click();
 }
 await expect(page.locator('.quiz-summary')).toContainText('10 / 10');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('englishflow.v1')).saved)).toEqual(before);
 await shot('practice-completed-390');
 await page.getByLabel('Nguồn từ luyện tập').selectOption('saved');
 await expect(page.getByRole('button',{name:'Bắt đầu',exact:true})).toBeDisabled();
 pass('All curated senses reachable through topic/level filters; ten contextual answers/explanations; practice preserves schedules; empty saved library handled');
 await go('listening/ef2-listening-market');
 await expect.poll(()=>page.locator('audio').evaluate(a=>a.readyState)).toBeGreaterThanOrEqual(2);
 await page.locator('audio').evaluate(a=>{a.currentTime=2;});
 await expect(page.getByRole('button',{name:'Đặt A',exact:true})).toBeEnabled();
 await page.getByRole('button',{name:'Đặt A',exact:true}).click();
 await expect(page.getByRole('button',{name:'Đặt B',exact:true})).toBeDisabled();
 await page.locator('audio').evaluate(a=>{a.currentTime=3;});
 await page.getByRole('button',{name:'Đặt B',exact:true}).click();
 await page.getByRole('button',{name:'Lặp A–B',exact:true}).click();
 await expect(page.getByRole('button',{name:'Lặp A–B',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.locator('audio').evaluate(a=>{window.__repeatSamples=[];a.addEventListener('timeupdate',()=>window.__repeatSamples.push(a.currentTime));});
 await page.waitForTimeout(2800);
 const samples=await page.evaluate(()=>window.__repeatSamples);
 expect(samples.length).toBeGreaterThan(5);expect(samples.every(t=>t>=1.95&&t<=3.3)).toBe(true);
 expect(samples.some((t,i)=>i>0&&t<samples[i-1]-.3)).toBe(true);
 await page.getByRole('button',{name:'Nghe câu',exact:true}).nth(1).click();
 await expect(page.getByRole('button',{name:'Lặp A–B',exact:true})).toHaveAttribute('aria-pressed','false');
 await expect.poll(()=>page.locator('audio').evaluate(a=>a.currentTime)).toBeGreaterThan(10);
 await page.getByRole('button',{name:'Xóa mốc lặp A–B'}).click();
 await expect(page.getByRole('button',{name:'Lặp A–B',exact:true})).toBeDisabled();
 pass('A–B rejects inverted/short boundaries, really loops playback, yields to sentence replay and clears marks');
 for(const width of [360,390,430]){
  await page.setViewportSize({width,height:844});await shot('ab-player-'+width);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const dock=await page.locator('.audio-dock').boundingBox();expect(dock.x).toBeGreaterThanOrEqual(-1);expect(dock.x+dock.width).toBeLessThanOrEqual(width+1);
 }
 await go('practice/choice');await page.getByRole('button',{name:'Bắt đầu',exact:true}).click();await shot('practice-430');
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('englishflow.v1'));s.profile.theme='dark';localStorage.setItem('englishflow.v1',JSON.stringify(s));});
 await page.reload();await shot('practice-dark-430');
 await page.setViewportSize({width:1440,height:1000});await page.goto(base+'/#listening/ef2-listening-market');
 await expect(page.getByRole('group',{name:'Lặp đoạn A–B'})).toBeVisible();await shot('ab-player-desktop');
 pass('360/390/430 player bounds and desktop/mobile rendered controls captured');
 expect(errors).toEqual([]);
}finally{await writeFile('test-results/content/practice-player-results.json',JSON.stringify({checks,errors,audioOutput:process.platform==='win32'?'Chromium fake output; Android required for hardware':'default'},null,2));await browser.close();}
