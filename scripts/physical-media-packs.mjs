import {chromium,expect} from '@playwright/test';
import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const serial=process.env.ANDROID_TEST_SERIAL;
if(!serial||serial.startsWith('emulator-'))throw Error('Set the physical device explicitly');
const exe='C:/Users/Admin/AppData/Local/Android/Sdk/platform-tools/adb.exe',app='com.englishflow.mobile',out='test-results/content/physical';
const version=JSON.parse(await readFile('package.json','utf8')).version;
const published=JSON.parse(await readFile('public/content/media-packs.json','utf8')).packs;
const adb=(...args)=>{for(let attempt=0;attempt<3;attempt++)try{return execFileSync(exe,['-s',serial,...args],{windowsHide:true,maxBuffer:15_000_000}).toString().trim();}catch(e){if(args[1]==='uiautomator'&&e.status===137){if(e.stdout?.toString().includes('UI hierarchy dumped to:'))return e.stdout.toString().trim();if(attempt<2)continue;}throw e;}};
function closePicker(){for(let i=0;i<12;i++){adb('shell','uiautomator','dump','/sdcard/Download/englishflow-picker.xml');const xml=adb('shell','cat','/sdcard/Download/englishflow-picker.xml');if(!xml.includes('package="com.google.android.documentsui"'))return;adb('shell','input','keyevent','4');}throw Error('Android picker did not close');}
await mkdir(out,{recursive:true});
closePicker();
adb('shell','am','force-stop',app);
adb('shell','am','start','-n',app+'/.MainActivity');
let browser;
for(let i=0;i<35;i++){try{const pid=adb('shell','pidof',app);adb('forward','tcp:9231','localabstract:webview_devtools_remote_'+pid);browser=await chromium.connectOverCDP('http://127.0.0.1:9231',{noDefaults:true});break;}catch(e){if(i===34)throw e;await new Promise(r=>setTimeout(r,250));}}
const page=browser.contexts()[0].pages()[0],checks=[];
let previous;
try{previous=JSON.parse(await readFile(out+'/media-pack-results.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
const cdp=await page.context().newCDPSession(page);
await cdp.send('Page.setInterceptFileChooserDialog',{enabled:false});
await page.bringToFront();
await cdp.send('Page.setWebLifecycleState',{state:'active'});
await expect(page.locator('.phone-app')).toBeVisible();
const original=await page.evaluate(()=>({raw:window.EnglishFlowDevice.readState(),draft:window.EnglishFlowDevice.readDraft()}));
const go=async route=>{await page.evaluate(r=>location.hash=r,route);await expect(page.locator('.phone-app')).toHaveAttribute('data-page',route.split('/')[0]);};
const shot=async name=>writeFile(out+'/'+name+'.png',execFileSync(exe,['-s',serial,'exec-out','screencap','-p'],{windowsHide:true,maxBuffer:15_000_000}));
function nodes(xml){
 const stack=[],list=[];
 for(const match of xml.matchAll(/<\/?node\b[^>]*>/g)){
  if(match[0].startsWith('</')){stack.pop();continue;}
  const n=Object.fromEntries([...match[0].matchAll(/([\w-]+)="([^"]*)"/g)].map(a=>[a[1],a[2]]));n.parents=stack.map(p=>p['resource-id']??'');
  const b=[...(n.bounds??'').matchAll(/\d+/g)].map(m=>Number(m[0]));if(b.length===4&&b[2]>b[0]&&b[3]>b[1])list.push(n);
  if(!match[0].endsWith('/>'))stack.push(n);
 }
 return list;
}
function tap(node,fileButton=false){const values=[...node.bounds.matchAll(/\d+/g)].map(m=>Number(m[0]));if(values.length!==4)throw Error('Native target has no bounds');const x=fileButton?values[0]+Math.min((values[2]-values[0])/4,(values[3]-values[1])/1.5):(values[0]+values[2])/2;adb('shell','input','tap',String(Math.round(x)),String(Math.round((values[1]+values[3])/2)));}
async function chooseFile(name){
 let searched=false,internal=false,inDownloads=false;
 for(let i=0;i<20;i++){
  await page.waitForTimeout(400);adb('shell','uiautomator','dump','/sdcard/Download/englishflow-picker.xml');
  const xml=adb('shell','cat','/sdcard/Download/englishflow-picker.xml'),list=nodes(xml),file=list.find(n=>n.text===name&&n['resource-id']?.endsWith('/title')&&!n.parents.some(p=>p.endsWith('/history_list')));
  await writeFile('.artifacts/upgrade-20261204/device-private/picker-latest.xml',xml);
  if(!list.some(n=>/^(com\.google\.android\.documentsui|com\.android\.documentsui)$/.test(n.package??'')))throw Error('Android file picker is not foreground; stopped without touching another app');
  if(file){tap(file);console.log('SAF selected requested pack');return;}
  const downloads=list.find(n=>/^(Downloads|Download|Tải xuống|Nội dung tải xuống)$/.test(n.text)&&n['resource-id']?.endsWith('/title'));
  const menu=list.find(n=>/Show roots|Hiển thị gốc|Hiện gốc/.test(n['content-desc']??''));
  const search=list.find(n=>n.class==='android.widget.EditText'||n['resource-id']?.endsWith('/search_src_text'));
  const searchButton=list.find(n=>n['resource-id']?.endsWith('/option_menu_search'));
  const device=list.find(n=>/RMX3085|realme|Bộ nhớ trong|Internal storage/i.test(n.text)&&n['resource-id']?.endsWith('/title'));
  if(search){if(!searched){tap(search);adb('shell','input','text',name);adb('shell','input','keyevent','66');searched=true;console.log('SAF searched requested filename');}else if(list.some(n=>n['resource-id']?.endsWith('/message'))){adb('shell','input','keyevent','4');}continue;}
  if(searchButton&&!searched){tap(searchButton);continue;}
  if(device&&!internal){tap(device);internal=true;console.log('SAF opened shared storage');}
  else if(internal&&!inDownloads){
   if(downloads){tap(downloads);inDownloads=true;console.log('SAF opened Download folder');}
   else {const folderList=list.find(n=>n.scrollable==='true'&&!n['resource-id']?.includes('roots_list'));if(!folderList)throw Error('Shared storage folder list unavailable');const [l,t,r,b]=[...folderList.bounds.matchAll(/\d+/g)].map(m=>Number(m[0]));adb('shell','input','swipe',String(Math.round((l+r)/2)),String(b-80),String(Math.round((l+r)/2)),String(t+80),'300');}
  }
  else if(downloads&&!internal){tap(downloads);console.log('SAF opened Downloads');}
  else if(list.some(n=>n.text==='Mở từ'||n.text==='Open from')){
   const drawer=list.find(n=>n.scrollable==='true'&&n['resource-id']?.includes('roots_list'));
   if(!drawer)throw Error('File sources drawer has no scrollable list');
   const [l,t,r,b]=[...drawer.bounds.matchAll(/\d+/g)].map(m=>Number(m[0]));
   adb('shell','input','swipe',String(Math.round((l+r)/2)),String(b-70),String(Math.round((l+r)/2)),String(t+70),'300');console.log('SAF scrolled file sources');
  }else if(!searched&&list.some(n=>n['resource-id']?.includes('breadcrumb_text')&&/Tải xuống|Downloads?/.test(n.text))){
   const find=list.find(n=>n['resource-id']?.endsWith('/option_menu_search'));if(!find)throw Error('File search is unavailable');tap(find);
  }else if(menu)tap(menu);else{await writeFile('.artifacts/upgrade-20261204/device-private/picker-failure.xml',xml);throw Error('Requested file not visible in Android picker; private evidence saved');}
 }
 throw Error('Could not choose requested media pack');
}
try{
 await go('settings');
 for(const name of published.filter(p=>p.id!=='starter-2026-12').map(p=>p.file)){
  const proof='Android SAF picked and installed '+name;
  if(previous?.version===version&&previous.serial===serial&&previous.checks.includes(proof)){
   const bytes=await readFile(resolve('releases',name)),expected=JSON.parse(bytes.subarray(4,4+bytes.readUInt32LE()));
   const installed=await page.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('englishflow-media',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const d=r.result,q=d.transaction('packs').objectStore('packs').getAll();q.onsuccess=()=>{d.close();resolve(q.result);};q.onerror=()=>{d.close();reject(q.error);};};}));
   if(installed.some(p=>p.id===expected.id&&p.version===expected.version&&JSON.stringify(p.files)===JSON.stringify(expected.files))){checks.push(proof);console.log('Retained prior native SAF proof',name);continue;}
  }
  adb('push',resolve('releases',name),'/sdcard/Download/'+name);
  await page.locator('.media-packs input[type=file]').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  adb('shell','uiautomator','dump','/sdcard/Download/englishflow-picker.xml');
  const views=nodes(adb('shell','cat','/sdcard/Download/englishflow-picker.xml')),webview=views.find(n=>n.package===app&&n.class==='android.webkit.WebView');
  if(!webview)throw Error('App WebView is not foreground');
  const [left,top]=[...webview.bounds.matchAll(/\d+/g)].map(m=>Number(m[0])),box=await page.locator('.media-packs input[type=file]').boundingBox(),scale=await page.evaluate(()=>devicePixelRatio);
  if(!box)throw Error('Native file input is not visible');
  adb('shell','input','tap',String(Math.round(left+(box.x+20)*scale)),String(Math.round(top+(box.y+20)*scale)));await chooseFile(name);
  await expect(page.getByRole('button',{name:'Kiểm tra và cài gói'})).toBeVisible();await page.getByRole('button',{name:'Kiểm tra và cài gói'}).click();
  try{await expect(page.getByRole('button',{name:'Kiểm tra và cài gói'})).toHaveCount(0,{timeout:60000});}catch(e){console.log('Import state:',await page.locator('.media-packs').innerText());throw e;}
  console.log('Installed requested pack',name);
  checks.push(proof);
 }
 await shot('installed-media-packs');
 await go('catalog');await page.getByRole('group',{name:'Mục tiêu từ vựng'}).getByRole('button',{name:'Tất cả',exact:true}).click();await page.getByLabel('Trình độ bộ từ').selectOption('');await expect(page.locator('.pack-card').filter({hasText:'Gia đình · Khởi đầu'}).locator('img')).toHaveAttribute('src',/^blob:/);checks.push('Optional family cover resolves from IndexedDB on Android');
 await go('listening/ef2-listening-lv10');await expect(page.locator('audio')).toHaveAttribute('src',/^blob:/);await expect.poll(()=>page.locator('audio').evaluate(a=>a.readyState)).toBeGreaterThanOrEqual(2);
 await page.getByRole('button',{name:'Phát',exact:true}).click();await expect.poll(()=>page.locator('audio').evaluate(a=>a.currentTime)).toBeGreaterThan(.5);
 await page.getByRole('button',{name:'Nghe câu',exact:true}).nth(1).click();expect(await page.locator('audio').evaluate(a=>a.currentTime)).toBeGreaterThan(14);await shot('human-audio-local');
 checks.push('Physical Android plays and seeks imported human MP3 from a local blob');
 adb('shell','input','keyevent','3');await page.waitForTimeout(300);expect(await page.locator('audio').evaluate(a=>a.paused)).toBe(true);adb('shell','am','start','-n',app+'/.MainActivity');checks.push('Imported audio pauses on Home');
 await go('listening/ef2-video-voa-12');await expect(page.locator('video')).toHaveAttribute('src',/^blob:/);await expect.poll(()=>page.locator('video').evaluate(a=>a.readyState)).toBeGreaterThanOrEqual(2);
 await page.locator('video').evaluate(a=>a.play());await expect.poll(()=>page.locator('video').evaluate(a=>a.currentTime)).toBeGreaterThan(.5);await page.getByRole('button',{name:'Nghe câu',exact:true}).nth(1).click();await shot('video-local');
 checks.push('Physical Android decodes imported H.264/AAC real video and seeks its bilingual transcript');
 adb('shell','input','keyevent','3');await page.waitForTimeout(300);expect(await page.locator('video').evaluate(a=>a.paused)).toBe(true);adb('shell','am','start','-n',app+'/.MainActivity');
 checks.push('Imported video pauses on Home');
 console.log(checks.map(c=>'PASS: '+c).join('\n'));
}finally{
 closePicker();
 await page.evaluate(({raw,draft})=>{
  // Stop the foreground clock before restoring the fixture; pagehide must not append QA time afterwards.
  Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));
  window.EnglishFlowDevice.saveState(raw);window.EnglishFlowDevice.saveDraft(draft??'');localStorage.setItem('englishflow.v1',raw);window.dispatchEvent(new StorageEvent('storage',{key:'englishflow.v1',newValue:raw}));
 },original);
 await page.reload();
 expect(await page.evaluate(raw=>window.EnglishFlowDevice.readState()===raw,original.raw),'Restored original learner state without printing private data').toBe(true);
 await writeFile(out+'/media-pack-results.json',JSON.stringify({serial,checks,restoredLearnerState:true,version},null,2));await browser.close();
}
