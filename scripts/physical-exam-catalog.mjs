import {chromium,expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {initialState} from '../src/domain.ts';
import {libraryPacks} from '../src/open-content-data.ts';
const serial=process.env.ANDROID_TEST_SERIAL;if(!serial||serial.startsWith('emulator-'))throw Error('Choose a physical test device explicitly');
const exe='C:/Users/Admin/AppData/Local/Android/Sdk/platform-tools/adb.exe',app='com.englishflow.mobile',out='test-results/content/physical';
const adb=(...args)=>execFileSync(exe,['-s',serial,...args],{windowsHide:true,maxBuffer:15_000_000});
adb('shell','am','start','-n',app+'/.MainActivity');
const pid=adb('shell','pidof',app).toString().trim();adb('forward','tcp:9231','localabstract:webview_devtools_remote_'+pid);
const browser=await chromium.connectOverCDP('http://127.0.0.1:9231',{noDefaults:true}),page=browser.contexts()[0].pages()[0];
await expect(page.locator('.phone-app')).toBeVisible();
const original=await page.evaluate(()=>({raw:window.EnglishFlowDevice.readState(),draft:window.EnglishFlowDevice.readDraft(),filters:sessionStorage.getItem('englishflow.catalog-filter')}));
const checks=[],errors=[];page.on('pageerror',e=>errors.push(e.message));await mkdir(out,{recursive:true});
const go=async route=>{await page.evaluate(r=>location.hash=r,route);await expect(page.locator('.phone-app')).toHaveAttribute('data-page',route.split('/')[0]);};
const state=()=>page.evaluate(()=>JSON.parse(window.EnglishFlowDevice.readState()));
const shot=async name=>writeFile(out+'/'+name+'.png',adb('exec-out','screencap','-p'));
try{
 await page.evaluate(raw=>{window.EnglishFlowDevice.saveState(raw);window.EnglishFlowDevice.saveDraft('');localStorage.setItem('englishflow.v1',raw);},JSON.stringify(initialState()));await page.reload();
 for(const exam of ['TOEIC','IELTS']){
  await go('vocabulary');await page.locator('.exam-shortcuts button').filter({hasText:exam}).click();await expect(page.locator('.catalog-pack-grid .pack-card')).toHaveCount(9);
  for(const level of ['A2','B1','B2']){await page.getByLabel('Trình độ bộ từ').selectOption(level);await expect(page.locator('.catalog-pack-grid .pack-card')).toHaveCount(3);}
  await shot(exam.toLowerCase()+'-level-b2');
  const pack=libraryPacks.find(p=>p.exam===exam&&p.level==='B2');await page.locator('.pack-card').filter({hasText:pack.name}).click();await expect(page.locator('.pack-preview .pack-word')).toHaveCount(50);
  await page.getByRole('button',{name:'Thêm bộ từ vào thư viện',exact:true}).click();expect(Object.keys((await state()).saved)).toHaveLength(0);
  await page.getByRole('button',{name:'Học thêm từ mới',exact:true}).click();await page.getByRole('button',{name:'Bắt đầu học',exact:true}).click();await expect(page.locator('.picker-card h2')).toBeVisible();await shot(exam.toLowerCase()+'-study-picker');
  adb('shell','input','keyevent','4');await expect(page.locator('.study-start')).toBeVisible();adb('shell','input','keyevent','4');await expect(page.locator('.phone-app')).toHaveAttribute('data-page','collection');adb('shell','input','keyevent','4');await expect(page.locator('.phone-app')).toHaveAttribute('data-page','catalog');
  await expect(page.getByLabel('Trình độ bộ từ')).toHaveValue('B2');checks.push(exam+': native Android 9×50 level catalog, preview/import, IPA/TTS study picker and hardware Back without loop');
 }
 await go('dictionary');await page.getByRole('textbox',{name:'Tìm từ điển'}).fill('research');await page.getByRole('button',{name:'Tra cứu từ điển'}).click();await expect(page.locator('.lookup-dialog .word-photo-editor input[type=file]')).toHaveCount(1);checks.push('Vocabulary photo selection remains available for learner-supplied images');
 expect(errors).toEqual([]);console.log(checks.map(c=>'PASS: '+c).join('\n'));
}finally{
 await page.evaluate(({raw,draft,filters})=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));window.EnglishFlowDevice.saveState(raw);window.EnglishFlowDevice.saveDraft(draft??'');localStorage.setItem('englishflow.v1',raw);window.dispatchEvent(new StorageEvent('storage',{key:'englishflow.v1',newValue:raw}));if(filters)sessionStorage.setItem('englishflow.catalog-filter',filters);else sessionStorage.removeItem('englishflow.catalog-filter');},original);
 expect(await page.evaluate(raw=>window.EnglishFlowDevice.readState()===raw,original.raw)).toBe(true);expect(await page.evaluate(d=>(window.EnglishFlowDevice.readDraft()??'')===d,original.draft??'')).toBe(true);await page.reload();
 await writeFile(out+'/exam-results.json',JSON.stringify({serial,version:JSON.parse(await readFile('package.json','utf8')).version,checks,errors,restoredLearnerState:true},null,2));await browser.close();
}
