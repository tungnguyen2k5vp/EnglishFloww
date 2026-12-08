import {chromium,expect} from '@playwright/test';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const starter='releases/'+JSON.parse(await readFile('public/content/media-packs.json','utf8')).packs.find(p=>p.id==='starter-2026-12').file;
const browser=await chromium.launch({channel:'chrome',headless:true,args:process.platform==='win32'?['--disable-audio-output']:[]}),context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage();
const checks=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
await mkdir('test-results/content',{recursive:true});
try{
 await page.goto('http://127.0.0.1:4178/mobile.html#catalog');await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
 const cache=await page.evaluate(async()=>{const names=await caches.keys(),name=names.find(n=>n.startsWith('englishflow-'));return (await (await caches.open(name)).keys()).map(r=>new URL(r.url).pathname);});
 expect(cache).toContain('/photos/food-apple.webp');expect(cache).toContain('/lessons/ef2-listening-market.mp3');expect(cache.some(p=>p.includes('phonemes.onnx'))).toBe(false);expect(cache.some(p=>p.startsWith('/dictionary/')&&!['/dictionary/manifest.json','/dictionary/attribution.html'].includes(p))).toBe(false);checks.push('Starter precache excludes the full dictionary/model and optional media');
 await context.setOffline(true);await page.goto('http://127.0.0.1:4178/mobile.html#reading/ef2-reading-market');await expect(page.locator('.phone-reader')).toContainText('A Saturday lunch from the market');
 await expect.poll(()=>page.locator('.reader-hero img').evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
 await page.evaluate(()=>location.hash='listening/ef2-listening-market');await expect.poll(()=>page.locator('audio').evaluate(a=>a.readyState)).toBeGreaterThanOrEqual(2);expect(await page.locator('audio').evaluate(a=>a.duration)).toBeGreaterThan(60);
 await page.getByRole('button',{name:'Phát',exact:true}).click();await expect.poll(()=>page.locator('audio').evaluate(a=>a.currentTime)).toBeGreaterThan(.2);
 const r=await page.evaluate(async()=>{const response=await fetch('/lessons/ef2-listening-market.mp3',{headers:{Range:'bytes=100-199'}});return {status:response.status,bytes:(await response.arrayBuffer()).byteLength};});expect(r).toEqual({status:206,bytes:100});checks.push('Fully offline reading, photographs, MP3 playback and accurate byte range');
 await page.goto('http://127.0.0.1:4178/mobile.html#books/pinocchio');await expect(page.getByRole('heading',{name:'Pinocchio',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Đọc sách',exact:true}).click();await expect(page.locator('.ef-book-paragraph').first()).toBeVisible();
 for(const path of ['/content/library-expansion.json','/content/ielts-tests.json','/content/ielts-audio/listening-full-1-part-1.mp3']){
  expect(await page.evaluate(async path=>{const r=await fetch(path);return r.ok&&(await r.arrayBuffer()).byteLength>1000;},path)).toBe(true);
 }
 checks.push('Bundled books, stories and full Listening audio are accessible from the production service worker while offline');
 await page.evaluate(()=>location.hash='settings');await page.getByLabel('Chọn gói học liệu').setInputFiles(starter);await page.getByRole('button',{name:'Kiểm tra và cài gói'}).click();await expect(page.getByText('Đã cài gói. Ảnh và audio dùng được khi mất mạng.')).toBeVisible();checks.push('Offline media-pack file installation works without HTTP download/API key');
 expect(errors).toEqual([]);console.log(checks.map(c=>'PASS: '+c).join('\n'));
}finally{await writeFile('test-results/content/offline-results.json',JSON.stringify({checks,errors},null,2));await browser.close();}
