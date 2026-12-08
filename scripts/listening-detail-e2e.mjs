import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.env.TEST_BASE_URL ?? "http://127.0.0.1:5178";
const url = base + "/mobile.html#listening";
const id = "ef2-listening-bread-day";
const browser = await chromium.launch({ channel: "chrome" });
const out = "test-results/listening-detail";
await mkdir(out, { recursive: true });

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.goto(url);
  await page.getByRole("button", { name: "Bài nghe", exact: true }).click();
  const rows = page.locator(".media-catalog > button");
  await expect(rows).toHaveCount(18);
  await page.getByRole("button", { name: /Xem thêm/ }).click();
  await expect(rows).toHaveCount(36);
  await page.reload();
  await expect(rows).toHaveCount(36);
  await expect(page.getByRole("button", { name: "Bài nghe", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("textbox", { name: "Tìm bài nghe và video" }).fill("bread for our neighbours");
  await rows.first().click();
  await expect(page).toHaveURL(new RegExp(id + "$"));
  const audio = page.locator("audio");
  await expect.poll(() => audio.evaluate(el => el.duration)).toBeGreaterThan(30);
  await audio.evaluate(async el => { el.muted = true; await el.play(); });
  await expect.poll(() => audio.evaluate(el => el.currentTime)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Tiến 5 giây" }).click();
  await expect.poll(() => audio.evaluate(el => el.currentTime)).toBeGreaterThan(5);
  await page.getByRole("button", { name: "Tạm dừng" }).click();
  const time = await audio.evaluate(el => el.currentTime);
  await page.reload();
  await expect.poll(() => audio.evaluate(el => el.currentTime)).toBeGreaterThanOrEqual(time - 0.5);
  await page.screenshot({ path: out + "/detail.png" });

  const first = page.locator(".phone-transcript section").first();
  await first.getByRole("button", { name: "Ẩn dịch", exact: true }).click();
  await expect(first.locator(".translation")).toHaveCount(0);
  await first.getByRole("button", { name: "Dịch", exact: true }).click();
  await expect(first.locator(".translation")).toBeVisible();
  await first.locator(".media-transcript-text").evaluate(el => {
    const words = el.querySelectorAll(".word-link");
    window.getSelection()?.setBaseAndExtent(words[0].firstChild, 0, words[1].firstChild, words[1].textContent.length);
  });
  await expect(first.getByRole("button", { name: /Tra cụm/ })).toBeVisible();
  await page.evaluate(() => window.getSelection()?.removeAllRanges());

  const words = page.locator(".media-targets");
  await words.locator("summary").click();
  await words.getByRole("checkbox").first().check();
  await words.getByRole("button", { name: "Lưu mục đã chọn" }).click();
  const saved = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("englishflow.v1")).saved));
  expect(saved).toHaveLength(1);
  expect(saved[0].contexts[0]).toMatchObject({ kind: "media", id });
  await page.getByRole("button", { name: "Kiểm tra nghe hiểu" }).click();
  await expect(page.locator(".quiz-panel")).toBeVisible();

  await page.goto(url);
  await expect(page.getByRole("textbox", { name: "Tìm bài nghe và video" })).toHaveValue("bread for our neighbours");
  await page.getByRole("button", { name: "Đã nghe", exact: true }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Nghe tiếp");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  await desktop.goto(url + "/" + id);
  await expect(desktop.locator(".phone-transcript")).toBeVisible();
  await desktop.screenshot({ path: out + "/wide.png" });
  expect(await desktop.evaluate(() => document.documentElement.scrollWidth)).toBe(1440);
  console.log("PASS: listening filters, pagination, real playback and resume, transcript, selective context save, quiz and history");
} finally {
  await browser.close();
}
