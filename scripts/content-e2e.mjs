import {chromium,expect} from '@playwright/test';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {expectedAnswer} from '../src/vocabulary-questions.ts';
import {curatedPacks} from '../src/curated-content.ts';
const released=JSON.parse(await readFile('public/content/media-packs.json','utf8')).packs;
const packFile=id=>'releases/'+released.find(p=>p.id===id).file;
// Windows on this runner has no working hardware audio sink; keep real decoding and clock checks with Chromium's fake output. Android covers hardware playback.
const browser=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='win32'?['--disable-audio-output']:[]});
const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const page=await context.newPage(),base=process.env.TEST_BASE_URL??'http://127.0.0.1:5178';
const errors=[],checks=[];
page.on('pageerror',e=>errors.push(e.message));
const pass=name=>{checks.push(name);console.log('PASS:',name);};
const go=async route=>{await page.goto(base+'/mobile.html#'+route);await expect(page.locator('.phone-app')).toHaveAttribute('data-page',route.split('/')[0]);};
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('englishflow.v1')??'null'));
await mkdir('test-results/content',{recursive:true});
try{
 await go('catalog');await expect(page.locator('.pack-card .content-photo img')).toHaveCount(curatedPacks.filter(p=>p.image&&!p.exam).length);
 await page.getByLabel('Trình độ bộ từ').selectOption('A1');await page.screenshot({path:'test-results/content/catalog-390.png',fullPage:true});
 await page.locator('.pack-card').filter({hasText:'Đồ ăn · Khởi đầu'}).click();await page.getByRole('button',{name:'Thêm bộ từ vào thư viện'}).click();
 let saved=await state();expect(saved.collections.some(c=>c.id==='ef2-pack-1')).toBe(true);expect(Object.keys(saved.saved)).toHaveLength(0);pass('Photographed starter catalog and explicit pack import do not create study progress');
 await go('reading/ef2-reading-river');await page.locator('.phone-reader .word-link').filter({hasText:/^bank$/}).first().click();
 await page.getByLabel('Chọn nghĩa từ điển').selectOption('ef2-nature-bank-river');
 await expect(page.locator('.lookup-dialog .content-photo img')).toHaveAttribute('src',/nature-bank-river/);
 await expect(page.locator('.saved-context')).toContainText('river bank');
 await page.getByRole('button',{name:'Lưu từ để ôn tập'}).click();saved=await state();
 expect(saved.saved['ef2-nature-bank-river'].phase).toBe('NEW');expect(saved.saved['ef2-nature-bank-river'].contexts[0].id).toBe('ef2-reading-river');
 await page.screenshot({path:'test-results/content/saved-sense-context.png',fullPage:true});
 await page.reload();await go('dictionary');await page.getByRole('textbox',{name:'Tìm từ điển'}).fill('bank');await page.getByRole('button',{name:'Tra cứu từ điển'}).click();
 await page.getByLabel('Chọn nghĩa từ điển').selectOption('ef2-travel-bank-money');await expect(page.locator('.lookup-dialog .content-photo img')).toHaveAttribute('src',/travel-bank-money/);
 await page.getByLabel('Chọn nghĩa từ điển').selectOption('ef2-nature-bank-river');await expect(page.locator('.saved-context')).toContainText('river bank');
 pass('Read → select the river sense → preserve image/bilingual passage on reload; financial bank keeps its own image');
 await page.getByRole('button',{name:'Đóng từ điển'}).click();
 await go('learn/daily');await page.getByRole('button',{name:'Bắt đầu học',exact:true}).click();
 for(let i=0;i<30&&!await page.locator('.picker-card h2').filter({hasText:/^bank$/}).count();i++)await page.getByRole('button',{name:'Bỏ qua',exact:true}).click();
 await expect(page.locator('.picker-card')).toContainText('bờ sông');await expect(page.locator('.picker-card img')).toBeVisible();await page.getByRole('button',{name:'Học',exact:true}).click();
 let wrong=false;
 for(let step=0;step<60;step++){
  saved=await state();const session=saved.vocabulary?.session,task=session?.tasks[session.index];if(!task)break;
  const word=session.snapshots[task.wordId];
  expect(word.example).toContain('river bank');
  if(!session.checked){
   const target=expectedAnswer(task,word),options=page.locator('.review-choices button');
   if(await options.count())await page.getByRole('button',{name:target,exact:true}).click();
   else if(task.mode==='intro'){await page.getByRole('button',{name:'Đã xem · Tiếp tục',exact:true}).click();continue;}
   else await page.getByLabel('Câu trả lời',{exact:true}).fill(!wrong&&task.mode==='writing'?(wrong=true,'zzwrong'):target);
   await page.getByRole('button',{name:'Kiểm tra',exact:true}).click();
  }
  await expect(page.getByRole('button',{name:'Tiếp tục',exact:true})).toBeEnabled();await page.getByRole('button',{name:'Tiếp tục',exact:true}).click();
  await page.waitForTimeout(360);
 }
 saved=await state();expect(saved.vocabulary.session.committed).toContain('ef2-nature-bank-river');expect(saved.events.filter(e=>e.kind==='review'&&e.target==='ef2-nature-bank-river')).toHaveLength(1);
 const due=saved.saved['ef2-nature-bank-river'].due;await page.reload();expect((await state()).saved['ef2-nature-bank-river'].due).toBe(due);
 pass('Context-aware photographed learning, wrong-first retry, one schedule commit and restart');
 await go('listening/ef2-listening-market');await expect(page.locator('audio')).toHaveJSProperty('readyState',4);const duration=await page.locator('audio').evaluate(el=>el.duration);expect(duration).toBeGreaterThan(60);expect(duration).toBeLessThan(300);
 await page.getByRole('button',{name:'Phát',exact:true}).click();await expect.poll(()=>page.locator('audio').evaluate(el=>el.currentTime)).toBeGreaterThan(.2);
 await page.getByLabel('Tốc độ phát').selectOption('1.5');expect(await page.locator('audio').evaluate(el=>el.playbackRate)).toBe(1.5);
 await page.getByRole('button',{name:'Nghe câu',exact:true}).nth(1).click();expect(await page.locator('audio').evaluate(el=>el.currentTime)).toBeGreaterThan(10);
 await page.getByRole('button',{name:'Lặp lại',exact:true}).click();await expect(page.locator('audio')).toHaveJSProperty('loop',true);
 await page.screenshot({path:'test-results/content/listening-390.png',fullPage:true});pass('Real long MP3 duration, playback, segment seek, speed and loop');
 await go('settings');await page.locator('.media-packs input[type=file]').setInputFiles(packFile('starter-2026-12'));await expect(page.locator('.media-packs')).toContainText('103 tệp');
 await page.getByRole('button',{name:'Kiểm tra và cài gói'}).click();await expect(page.getByText('Đã cài gói. Ảnh và audio dùng được khi mất mạng.')).toBeVisible();
 const before=await state(),buffer=await readFile(packFile('starter-2026-12'));buffer[buffer.length-1]^=1;
 await page.locator('.media-packs input[type=file]').setInputFiles({name:'corrupt.efpack',mimeType:'application/octet-stream',buffer});await page.getByRole('button',{name:'Kiểm tra và cài gói'}).click();await expect(page.locator('.media-packs [role=alert]')).toContainText('Tệp bị hỏng');expect((await state()).saved).toEqual(before.saved);
 pass('Pack preview, full hash verification, atomic install and corrupt import protect learner state');
 const originalPack=await readFile(packFile('starter-2026-12')),headerLength=originalPack.readUInt32LE(),header=JSON.parse(originalPack.subarray(4,4+headerLength));
 header.files[0].id='unknown-photo';const changedHeader=Buffer.from(JSON.stringify(header)),changedLength=Buffer.alloc(4);changedLength.writeUInt32LE(changedHeader.length);
 await page.locator('.media-packs input[type=file]').setInputFiles({name:'unknown.efpack',mimeType:'application/octet-stream',buffer:Buffer.concat([changedLength,changedHeader,originalPack.subarray(4+headerLength)])});await page.getByRole('button',{name:'Kiểm tra và cài gói'}).click();await expect(page.locator('.media-packs [role=alert]')).toContainText('không khớp danh mục');
 expect(await page.locator('.media-packs > ul li').count()).toBe(1);expect((await state()).saved).toEqual(before.saved);
 await page.locator('.media-packs input[type=file]').setInputFiles(packFile('englishflow-next'));
 await page.evaluate(()=>{window.__realDigest=crypto.subtle.digest.bind(crypto.subtle);crypto.subtle.digest=async(...args)=>{await new Promise(r=>setTimeout(r,700));return window.__realDigest(...args);};});
 await page.getByRole('button',{name:'Kiểm tra và cài gói'}).click();await page.getByRole('button',{name:'Hủy',exact:true}).click();await expect(page.locator('.media-packs [role=alert]')).toContainText('Đã hủy');
 await page.evaluate(()=>{crypto.subtle.digest=window.__realDigest;delete window.__realDigest;});expect(await page.locator('.media-packs > ul li').count()).toBe(1);
 pass('Unknown catalog files and cancellation leave installed packs and learner progress intact');
 for(const file of ['englishflow-next','englishflow-classic-stories-1'].map(id=>released.find(p=>p.id===id).file)){
  await page.locator('.media-packs input[type=file]').setInputFiles('releases/'+file);await page.getByRole('button',{name:'Kiểm tra và cài gói'}).click();await expect(page.getByRole('button',{name:'Kiểm tra và cài gói'})).toHaveCount(0);
 }
 expect(await page.locator('.media-packs > ul li').count()).toBe(3);
 await go('catalog');await page.getByLabel('Trình độ bộ từ').selectOption('');await expect(page.locator('.pack-card').filter({hasText:'Gia đình · Khởi đầu'}).locator('img')).toHaveAttribute('src',/^blob:/);
 await go('listening/ef2-listening-lv10');await expect(page.locator('audio')).toHaveAttribute('src',/^blob:/);await expect.poll(()=>page.locator('audio').evaluate(a=>a.readyState)).toBeGreaterThanOrEqual(2);
 const humanDuration=await page.locator('audio').evaluate(a=>a.duration);expect(humanDuration).toBeGreaterThan(120);expect(humanDuration).toBeLessThan(123);
 await page.getByRole('button',{name:'Phát',exact:true}).click();await expect.poll(()=>page.locator('audio').evaluate(a=>a.currentTime)).toBeGreaterThan(.3);
 await page.getByRole('button',{name:'Nghe câu',exact:true}).nth(1).click();expect(await page.locator('audio').evaluate(a=>a.currentTime)).toBeGreaterThan(14);
 await page.screenshot({path:'test-results/content/human-listening-390.png',fullPage:true});
 pass('Optional photographs and licensed human recordings install into IndexedDB and play/seek from local blobs');
 await go('dictionary');await page.getByRole('textbox',{name:'Tìm từ điển'}).fill('apple');await page.getByRole('button',{name:'Tra cứu từ điển'}).click();await page.getByLabel('Chọn nghĩa từ điển').selectOption('ef2-food-apple');
 await page.locator('.word-photo-editor input[type=file]').setInputFiles('public/photos/food-apple.webp');await expect(page.locator('.word-photo-editor img')).toHaveAttribute('src',/^blob:/);
 await expect.poll(async()=> (await state()).wordEdits?.['ef2-food-apple']?.image?.assetId).toMatch(/^user-/);saved=await state();expect(JSON.stringify(saved)).not.toContain('data:image');
 await page.reload();await go('settings');const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Xuất ảnh từ vựng cá nhân'}).click();const download=await downloadPromise;expect(download.suggestedFilename()).toBe('EnglishFlow-personal-photos.efpack');
 pass('Personal photo selection lives in IndexedDB, survives reload and exports separately from JSON state');
 for(const width of [360,390,430]){
  await page.setViewportSize({width,height:844});
  for(const route of ['home','catalog','reading/ef2-reading-market','listening/ef2-listening-market','grammar/present-simple','settings']){
   await go(route);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+route+' horizontal overflow').toBe(true);
  }
 }
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('englishflow.v1'));s.profile.theme='dark';localStorage.setItem('englishflow.v1',JSON.stringify(s));});await go('reading/ef2-reading-market');await page.screenshot({path:'test-results/content/reading-dark-430.png',fullPage:true});
 await page.setViewportSize({width:1440,height:1000});await page.goto(base+'/#reading/ef2-reading-market');await page.screenshot({path:'test-results/content/reading-desktop.png',fullPage:true});
 pass('360/390/430 mobile layouts, dark reader and shared desktop reading');
 expect(errors).toEqual([]);
}finally{await writeFile('test-results/content/results.json',JSON.stringify({checks,errors,audioOutput:process.platform==='win32'?'Chromium fake output; hardware playback checked on physical Android':'default'},null,2));await browser.close();}
