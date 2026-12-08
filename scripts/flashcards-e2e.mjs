import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const base = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:4178';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
page.setDefaultTimeout(5000);
const deck = page.locator('.word-flashcards');
const face = deck.locator('.flashcard-face');
const card = deck.locator('.flashcard-prompt');
const button = name => page.getByRole('button', { name, exact: true });
const data = () => page.evaluate(() => JSON.parse(localStorage.getItem('englishflow.v1')));
try {
  await page.goto(base + '/mobile.html#flashcards');
  await expect(card).toBeVisible();
  await face.getByRole('button').click();
  await expect(face).toContainText('Mặt sau');
  const checkpoint = (await data()).flashcards.checkpoints['@all'];
  await page.evaluate(({ wordId }) => {
    const state = JSON.parse(localStorage.getItem('englishflow.v1'));
    const collectionId = state.collections.find(collection => collection.wordIds.includes(wordId)).id;
    const now = Date.now();
    state.saved[wordId] = { wordId, collectionId, note: 'Giữ nguyên ghi chú', due: now + 86400000, interval: 1, ease: 2.5, repetitions: 2, lapses: 1, added: now, phase: 'REVIEW', algorithm: 2 };
    localStorage.setItem('englishflow.v1', JSON.stringify(state));
  }, checkpoint);
  await page.reload();
  await expect(face).toContainText('Mặt sau');
  const initial = await data();
  assert.deepEqual(initial.flashcards.checkpoints['@all'], checkpoint);
  assert.equal(initial.saved[checkpoint.wordId].phase, 'REVIEW');
  await button('Đánh dấu sao').click();
  await button('Có sao (1)').click();
  await expect(deck.getByRole('status', { name: 'Tiến độ thẻ' })).toHaveText('1 / 1');
  await button('Tùy chọn thẻ').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await button('Bỏ đánh dấu sao').click();
  await expect(deck).toContainText('Chưa có thẻ đánh dấu sao');
  await button('Tất cả').click();
  await button('Trộn thẻ').click();
  assert.deepEqual([...((await data()).flashcards.checkpoints['@all'].queue)].sort(), [...checkpoint.queue].sort());

  await button('Cài đặt flashcards').click();
  const settings = page.getByRole('dialog');
  await settings.getByLabel('Mặt trước', { exact: true }).selectOption('meaning');
  await settings.getByLabel('Ví dụ Anh–Việt ở mặt trước').check();
  await settings.getByLabel('Lật sau (giây)').fill('1');
  await settings.getByLabel('Chuyển sau (giây)').fill('1');
  await page.keyboard.press('Escape');
  await expect(card).toHaveAttribute('lang', 'vi');
  await expect(face.locator('.flashcard-example [lang=en]')).toBeVisible();
  await button('Tự chạy').click();
  await expect(face).toContainText('Mặt sau');
  await expect(deck.getByRole('status', { name: 'Tiến độ thẻ' })).toContainText('2 /');
  await button('Cài đặt flashcards').click();
  await page.keyboard.press('Escape');
  await expect(button('Tự chạy')).toHaveAttribute('aria-pressed', 'false');
  await expect(face).toContainText('Mặt trước');
  await button('Tự chạy').click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(button('Tự chạy')).toHaveAttribute('aria-pressed', 'false');
  await page.evaluate(() => delete document.hidden);

  await button('Tùy chọn thẻ').click();
  await button('Tra trong từ điển').click();
  await expect(page.locator('.phone-app')).toHaveAttribute('data-page', 'dictionary');
  await page.goBack();
  await expect(deck.getByRole('status', { name: 'Tiến độ thẻ' })).toContainText('2 /');
  const after = await data();
  assert.deepEqual(after.saved, initial.saved);
  assert.deepEqual(after.events.filter(event => event.kind !== 'time'), initial.events.filter(event => event.kind !== 'time'));
  assert.deepEqual(after.vocabulary, initial.vocabulary);
  assert.ok(await deck.evaluate(el => el.scrollWidth <= el.clientWidth));
  console.log('Flashcard faces, settings, stars, shuffle, autoplay, Back, and unchanged SRS verified.');
} finally {
  await browser.close();
}
