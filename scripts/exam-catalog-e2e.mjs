import {chromium,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {libraryPacks} from '../src/open-content-data.ts';
import {words} from '../src/data.ts';
const browser=await chromium.launch({channel:'chrome',headless:true}),context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),page=await context.newPage();
const base=process.env.TEST_BASE_URL??'http://127.0.0.1:5178',checks=[],errors=[];
page.on('pageerror',e=>errors.push(e.message));
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('englishflow.v1')));
const go=async route=>{await page.goto(base+'/mobile.html#'+route);await expect(page.locator('.phone-app')).toHaveAttribute('data-page',route.split('/')[0]);};
const shot=name=>page.screenshot({path:'test-results/content/'+name+'.png',fullPage:true});
await mkdir('test-results/content',{recursive:true});
try{
 for(const exam of ['TOEIC','IELTS']){
  const packs=libraryPacks.filter(p=>p.exam===exam);expect(packs).toHaveLength(9);expect(packs.every(p=>p.wordIds.length===50)).toBe(true);
  await go('vocabulary');await page.locator('.exam-shortcuts button').filter({hasText:exam}).click();
  await expect(page.locator('.catalog-tracks button').filter({hasText:new RegExp('^'+exam+'$')})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.catalog-pack-grid .pack-card')).toHaveCount(9);
  for(const level of ['A2','B1','B2']){
   await page.getByLabel('Trình độ bộ từ').selectOption(level);await expect(page.locator('.catalog-pack-grid .pack-card')).toHaveCount(3);
   expect(packs.filter(p=>p.level===level)).toHaveLength(3);
  }
  await shot(exam.toLowerCase()+'-b2-catalog');
  const pack=packs.find(p=>p.level==='B2');await page.locator('.catalog-pack-grid .pack-card').filter({hasText:pack.name}).click();
  await expect(page.locator('.pack-preview .pack-word')).toHaveCount(50);
  const first=words.find(w=>w.id===pack.wordIds[0]);expect(first.ipa&&first.exampleVi&&first.definition&&first.collocations.length).toBeTruthy();
  await page.getByRole('button',{name:'Thêm bộ từ vào thư viện',exact:true}).click();
  expect(Object.keys((await state()).saved)).toHaveLength(0);expect((await state()).collections.find(c=>c.id===pack.id).exam).toBe(exam);
  await page.getByRole('button',{name:'Học thêm từ mới',exact:true}).click();await page.getByRole('button',{name:'Bắt đầu học',exact:true}).click();
  await expect(page.locator('.picker-card h2')).toBeVisible();await expect(page.locator('.picker-card')).toContainText(words.find(w=>w.id===pack.wordIds[0]).term);
  await page.getByRole('button',{name:'Quay lại phần học từ',exact:true}).click();
  await page.evaluate(()=>window.englishFlowBack());await expect(page.locator('.phone-app')).toHaveAttribute('data-page','collection');
  await page.getByRole('button',{name:'Quay lại',exact:true}).click();await expect(page.locator('.phone-app')).toHaveAttribute('data-page','catalog');
  await expect(page.getByLabel('Trình độ bộ từ')).toHaveValue('B2');
  await page.reload();expect((await state()).collections.find(c=>c.id===pack.id).stage).toBe(pack.stage);await expect(page.getByLabel('Trình độ bộ từ')).toHaveValue('B2');
  checks.push(exam+': 9×50 across A2/B1/B2, full preview, import without scheduling, metadata survives reload, learn entry and Back/filter restoration');
 }
 await go('practice/choice');await page.getByLabel('Nguồn từ luyện tập').selectOption('IELTS');await page.getByLabel('Trình độ từ luyện tập').selectOption('B2');await page.getByRole('button',{name:'Bắt đầu',exact:true}).click();await expect(page.locator('.quiz-panel')).toBeVisible();
 const prompt=await page.locator('.quiz-panel h3').innerText(),ids=new Set(libraryPacks.filter(p=>p.exam==='IELTS'&&p.level==='B2').flatMap(p=>p.wordIds));expect(words.some(w=>ids.has(w.id)&&prompt.includes('“'+w.term+'”')&&prompt.includes(w.example))).toBe(true);
 await shot('ielts-practice');checks.push('Practice uses the selected exam and level, with real contextual questions');
 for(const width of [360,390,430]){
  await page.setViewportSize({width,height:844});await go('catalog/TOEIC');await page.getByLabel('Trình độ bộ từ').selectOption('A2');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await shot('exam-catalog-'+width);
 }
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('englishflow.v1'));s.profile.theme='dark';localStorage.setItem('englishflow.v1',JSON.stringify(s));});await page.reload();await shot('exam-catalog-dark');
 await page.evaluate(()=>{document.documentElement.style.fontSize='24px';});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await shot('exam-catalog-large-text');
 await page.setViewportSize({width:1440,height:1000});await page.goto(base+'/#vocabulary');await page.getByRole('button',{name:/TOEIC, IELTS và các chủ đề/}).click();await page.getByRole('button',{name:'IELTS',exact:true}).click();await expect(page.locator('.catalog-pack-grid .pack-card')).toHaveCount(9);await shot('exam-catalog-desktop');
 checks.push('360/390/430, dark, larger text and shared desktop catalog rendered without horizontal overflow');
 expect(errors).toEqual([]);console.log(checks.map(c=>'PASS: '+c).join('\n'));
}finally{await writeFile('test-results/content/exam-catalog-results.json',JSON.stringify({checks,errors},null,2));await browser.close();}
