import { chromium, expect } from '@playwright/test';

const browser=await chromium.launch({channel:'chrome',headless:true});
const base=(process.env.TEST_BASE_URL??'http://127.0.0.1:4178')+'/mobile.html#';
try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto(base+'browser');
  await page.getByText('Dán văn bản để tra từ',{exact:true}).click();
  await page.getByLabel('Đoạn tiếng Anh').fill('A small habit can change your day.');
  await page.getByRole('button',{name:'Đọc và tra từ',exact:true}).click();
  await page.locator('.translation-excerpt').getByText('habit',{exact:true}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button',{name:'Đóng từ điển'}).click();
  await page.getByLabel('Địa chỉ trang web').fill('https://en.wikipedia.org/wiki/Coral_reef');
  await page.getByRole('button',{name:'Mở địa chỉ'}).click();
  await page.getByRole('button',{name:'Đánh dấu trang',exact:true}).click();
  await page.reload();
  await page.getByText('Lịch sử và dấu trang',{exact:true}).click();
  await expect(page.getByRole('button',{name:/^en\.wikipedia\.org/})).toBeVisible();
  await page.goto(base+'speaking');
  await expect(page.getByText('Gia sư AI chưa kết nối trên thiết bị này')).toBeVisible();
  await page.getByRole('button',{name:'Hội thoại hướng dẫn ngoại tuyến'}).click();
  await expect(page.getByText('Chọn một tình huống thực tế')).toBeVisible();
  console.log('PASS: production URL reader pasted text/dictionary/link bookmarks and Tutor offline fallback');
} finally { await browser.close(); }
