import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.env.TEST_BASE_URL ?? "http://127.0.0.1:5178";
const browser = await chromium.launch({ channel: "chrome" });
const out = "test-results/desktop-learning";
await mkdir(out, { recursive: true });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(base + "/#reading");
  const main = page.locator("main");
  const nav = page.getByRole("navigation", { name: "Điều hướng chính" });
  const stories = page.getByRole("navigation", { name: "Thể loại đọc" });
  for (const [label, route] of [["Truyện song ngữ", "bilingual"], ["Truyện chêm từ", "mixed"], ["Tin song ngữ", "news"]]) {
    await stories.getByRole("link", { name: label }).click();
    await expect(stories.getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
    await main.locator(".story-list button").first().click();
    await expect(page).toHaveURL(new RegExp("/#" + route + "/"));
    await expect(main.locator(".story-reader")).toBeVisible();
  }
  await page.screenshot({ path: out + "/news.png" });

  await nav.getByRole("link", { name: "Sách EPUB" }).click();
  const books = main.locator(".ef-books");
  await books.getByRole("textbox", { name: "Tìm sách" }).fill("Alice");
  await books.locator(".ef-book-tile").first().click();
  await expect(main.locator(".ef-book-detail")).toBeVisible();
  await main.getByRole("button", { name: "Đọc sách", exact: true }).click();
  await expect(main.locator(".ef-book-reader article")).toBeVisible();
  await page.screenshot({ path: out + "/book.png" });

  await nav.getByRole("link", { name: "Flashcards" }).click();
  const deck = main.locator(".word-flashcards");
  await expect(deck).toBeVisible();
  await deck.locator(".flashcard-flip").click();
  await expect(deck.locator(".flashcard-face")).toHaveClass(/flipped/);
  await deck.getByRole("button", { name: "Cài đặt flashcards", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await page.screenshot({ path: out + "/flashcards.png" });

  await nav.getByRole("link", { name: "Luyện thi IELTS" }).click();
  await expect(main.locator(".ielts-exams")).toBeVisible();
  await page.screenshot({ path: out + "/ielts.png" });
  await main.getByRole("button", { name: /A roof that holds the rain/ }).click();
  await main.getByRole("button", { name: /Bắt đầu/ }).click();
  await expect(main.locator(".ielts-working")).toBeVisible();
  await main.getByRole("radio").first().check();
  await page.reload();
  await expect(main.getByRole("radio").first()).toBeChecked();
  await nav.getByRole("link", { name: "Tiến độ học tập" }).click();
  await expect(page).toHaveURL(/#progress$/);

  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await phone.goto(base + "/#reading");
  await phone.getByRole("link", { name: "Truyện song ngữ" }).click();
  await expect(phone.locator(".story-list")).toBeVisible();
  await phone.screenshot({ path: out + "/stories-phone.png" });
  await phone.getByRole("button", { name: "Mở menu điều hướng" }).click();
  await phone.getByRole("link", { name: "Sách EPUB" }).click();
  await expect(phone.locator(".ef-books")).toBeVisible();
  expect(await phone.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(errors).toEqual([]);
  console.log("PASS: index.html story, book, flashcard, IELTS and progress routes at desktop and phone widths");
} finally {
  await browser.close();
}
