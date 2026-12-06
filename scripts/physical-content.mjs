import {chromium,expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {initialState} from '../src/domain.ts';
import {expectedAnswer} from '../src/vocabulary-questions.ts';
const serial=process.env.ANDROID_TEST_SERIAL;
if(!serial||serial.startsWith('emulator-'))throw Error('Set the physical test device explicitly.');
const exe='C:/Users/Admin/AppData/Local/Android/Sdk/platform-tools/adb.exe',app='com.englishflow.mobile',out='test-results/content/physical';
const adb=(...args)=>execFileSync(exe,['-s',serial,...args],{windowsHide:true,maxBuffer:15_000_000}).toString().trim();
let browser,page,originalRaw,originalDraft;const checks=[],errors=[];
const pass=name=>{checks.push(name);console.log('PASS:',name);};
async function connect(){
 adb('shell','am','start','-n',app+'/.MainActivity');
 for(let i=0;i<35;i++){
  try{const pid=adb('shell','pidof',app);adb('forward','tcp:9231','localabstract:webview_devtools_remote_'+pid);browser=await chromium.connectOverCDP('http://127.0.0.1:9231',{noDefaults:true});page=browser.contexts()[0].pages()[0];await expect(page.locator('.phone-app')).toBeVisible();page.on('pageerror',e=>errors.push(e.message));return;}
  catch(e){if(i===34)throw e;await new Promise(r=>setTimeout(r,250));}
 }
}
const go=async route=>{await page.evaluate(r=>{location.hash=r},route);await expect(page.locator('.phone-app')).toHaveAttribute('data-page',route.split('/')[0]);};
const state=()=>page.evaluate(()=>JSON.parse(window.EnglishFlowDevice.readState()));
async function screenshot(name){await page.waitForTimeout(200);const png=execFileSync(exe,['-s',serial,'exec-out','screencap','-p'],{windowsHide:true,maxBuffer:12_000_000});await writeFile(out+'/'+name+'.png',png);}
await mkdir(out,{recursive:true});
try{
 await connect();originalRaw=await page.evaluate(()=>window.EnglishFlowDevice.readState());originalDraft=await page.evaluate(()=>window.EnglishFlowDevice.readDraft());
 const backup=(await readFile('.artifacts/upgrade-20261204/device-private/latest-backup.txt','utf8')).trim();
 const prior=JSON.parse(await readFile(backup+'/learner-state-before.json','utf8')),live=await state();
 expect(live.saved).toEqual(prior.saved);expect(live.collections).toEqual(prior.collections);expect(live.customWords).toEqual(prior.customWords);expect(live.vocabulary).toEqual(prior.vocabulary);pass('Install upgrade preserves learner cards, collections, custom words and interrupted study session from the latest private backup');
 const fixture=initialState();fixture.collections.push({id:'device-content-qa',name:'Kiểm thử ảnh và ngữ cảnh',description:'Temporary isolated test',level:'A1',topic:'QA',wordIds:['ef2-nature-bank-river','ef2-travel-bank-money']});
 await page.evaluate(json=>{if(!window.EnglishFlowDevice.saveState(json))throw Error('Cannot save temporary fixture');localStorage.setItem('englishflow.v1',json);},JSON.stringify(fixture));await page.reload();
 await go('catalog');await expect(page.locator('.pack-card img').first()).toBeVisible();await screenshot('catalog');
 await go('reading/ef2-reading-river');await page.locator('.phone-reader .word-link').filter({hasText:/^bank$/}).first().click();await page.getByLabel('Chọn nghĩa từ điển').selectOption('ef2-nature-bank-river');
 await page.locator('.dictionary-entry select').selectOption('device-content-qa');await page.getByRole('button',{name:'Lưu từ để ôn tập',exact:true}).click();
 await expect(page.locator('.lookup-dialog img')).toBeVisible();await page.locator('.lookup-dialog').evaluate(el=>el.scrollTop=0);await screenshot('lookup-sense-photo');
 expect((await state()).saved['ef2-nature-bank-river'].contexts[0].vi).toBeTruthy();
 adb('shell','input','keyevent','4');await expect(page.getByRole('dialog')).toHaveCount(0);
 await go('collection/device-content-qa');await page.getByRole('button',{name:'Học thêm từ mới'}).click();await page.getByRole('button',{name:'Bắt đầu học',exact:true}).click();await expect(page.locator('.picker-card img')).toBeVisible();await screenshot('picker');
 await page.getByRole('button',{name:'Học',exact:true}).click();await page.getByRole('button',{name:'Bắt đầu học 1 từ đã chọn'}).click();
 await page.getByLabel('Câu trả lời',{exact:true}).click();await page.getByLabel('Câu trả lời',{exact:true}).fill('ba');await screenshot('keyboard');
 adb('shell','input','keyevent','4');
 await page.reload();expect((await state()).vocabulary.session.snapshots['ef2-nature-bank-river'].example).toContain('river bank');
 let wrong=false;
 for(let i=0;i<40;i++){
  const s=await state(),x=s.vocabulary.session,t=x.tasks[x.index];if(!t)break;const target=expectedAnswer(t,x.snapshots[t.wordId]);
  if(!x.checked){if(await page.locator('.review-choices button').count())await page.getByRole('button',{name:target,exact:true}).click();else await page.getByLabel('Câu trả lời',{exact:true}).fill(!wrong&&t.mode==='writing'?(wrong=true,'wrongword'):target);await page.getByRole('button',{name:'Kiểm tra',exact:true}).click();}
  await expect(page.getByRole('button',{name:'Tiếp tục',exact:true})).toBeEnabled();await page.getByRole('button',{name:'Tiếp tục',exact:true}).click();await page.waitForTimeout(400);
 }
 const learned=await state();expect(learned.saved['ef2-nature-bank-river'].phase).not.toBe('NEW');expect(learned.events.filter(e=>e.kind==='review'&&e.target==='ef2-nature-bank-river')).toHaveLength(1);await screenshot('study-result');
 await page.getByRole('button',{name:'Về bộ từ vựng',exact:true}).click();adb('shell','input','keyevent','4');await expect(page.locator('.phone-app')).not.toHaveAttribute('data-page','learn');pass('Real lookup/photo/context, Android keyboard, reload draft, wrong-first learning and Back without navigation loop');
 await go('listening/ef2-listening-market');await expect.poll(()=>page.locator('audio').evaluate(a=>a.readyState)).toBeGreaterThanOrEqual(2);
 const duration=await page.locator('audio').evaluate(a=>a.duration);expect(duration).toBeGreaterThan(60);
 const ranges=await page.evaluate(async()=>{const src=document.querySelector('audio').src,r=await fetch(src,{headers:{Range:'bytes=100-199'}});return {status:r.status,bytes:(await r.arrayBuffer()).byteLength,range:r.headers.get('content-range')};});expect(ranges.status).toBe(206);expect(ranges.bytes).toBe(100);
 await page.getByRole('button',{name:'Phát',exact:true}).click();await expect.poll(()=>page.locator('audio').evaluate(a=>a.currentTime)).toBeGreaterThan(.5);
 await page.getByLabel('Tốc độ phát').selectOption('1.5');await page.getByRole('button',{name:'Nghe câu',exact:true}).nth(1).click();expect(await page.locator('audio').evaluate(a=>a.currentTime)).toBeGreaterThan(10);await screenshot('listening');
 adb('shell','input','keyevent','3');await page.waitForTimeout(600);expect(await page.locator('audio').evaluate(a=>a.paused)).toBe(true);adb('shell','am','start','-n',app+'/.MainActivity');
 pass('Native local MP3 decoding, HTTP 206 byte ranges, segment seeking, speed and pause on Home');
 const due=(await state()).saved['ef2-nature-bank-river'].due;await browser.close();browser=undefined;adb('shell','am','force-stop',app);await connect();expect((await state()).saved['ef2-nature-bank-river'].due).toBe(due);pass('Kill/reopen retains the reviewed card and exact due time');
 await go('grammar/present-simple');await expect(page.locator('.grammar-error')).toBeVisible();await screenshot('grammar');
 await go('settings');await expect(page.locator('.media-packs')).toBeVisible();await screenshot('media-pack-settings');
 expect(errors).toEqual([]);
}catch(error){
 if(page){await writeFile(out+'/failure-dialog.html',await page.locator('body').innerHTML().catch(()=>''));await screenshot('failure').catch(()=>{});}
 throw error;
}finally{
 if(page&&originalRaw){
  await page.evaluate(({raw,draft})=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));window.EnglishFlowDevice.saveState(raw);window.EnglishFlowDevice.saveDraft(draft);localStorage.setItem('englishflow.v1',raw);window.dispatchEvent(new StorageEvent('storage',{key:'englishflow.v1',newValue:raw}));},{raw:originalRaw,draft:originalDraft??''});
  expect(await page.evaluate(raw=>window.EnglishFlowDevice.readState()===raw,originalRaw)).toBe(true);expect(await page.evaluate(d=>window.EnglishFlowDevice.readDraft()===d,originalDraft??'')).toBe(true);checks.push('Restored original learner state and draft exactly');await page.reload();
 }
 await writeFile(out+'/results.json',JSON.stringify({serial,checks,errors,version:JSON.parse(await readFile('package.json','utf8')).version},null,2));
 if(browser)await browser.close();
}
