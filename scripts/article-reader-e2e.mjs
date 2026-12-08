import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const base = process.env.TEST_BASE_URL ?? "http://127.0.0.1:5178";
const id = "ef2-reading-bread-day";
const url = base + "/mobile.html#reading/" + id;
const browser = await chromium.launch({ channel: "chrome" });
const out = "test-results/article-reader";
await mkdir(out, { recursive: true });

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.goto(url);
  const reader = page.locator(".article-reader");
  const paragraphs = reader.locator(".reading-paragraph");
  await expect(reader).toBeVisible();
  await expect(reader.locator("audio")).toHaveAttribute("src", /listening-bread-day/);
  await expect.poll(() => reader.locator("audio").evaluate(el => el.duration)).toBeGreaterThan(0);
  await page.screenshot({ path: out + "/phone.png" });

  await page.getByRole("button", { name: "Hiện bản dịch" }).click();
  await expect(paragraphs.locator(".translation")).toHaveCount(await paragraphs.count());
  await paragraphs.first().getByRole("button", { name: "Dịch", exact: true }).click();
  await expect(paragraphs.first().locator(".translation")).toHaveCount(0);

  await page.getByRole("button", { name: "Cài đặt trình đọc" }).click();
  await page.getByLabel("Kiểu chữ").selectOption("serif");
  await page.getByLabel("Nền đọc").selectOption("sepia");
  await page.getByRole("button", { name: "Tăng Cỡ chữ" }).click();
  await page.getByRole("button", { name: "Đóng", exact: true }).click();
  await expect(reader).toHaveAttribute("data-paper", "sepia");
  await expect(paragraphs.first().locator(".english-text")).toHaveCSS("font-size", "18px");

  await paragraphs.first().locator(".english-text").evaluate(el => {
    const first = el.querySelectorAll(".word-link");
    const selected = window.getSelection();
    selected?.setBaseAndExtent(first[0].firstChild, 0, first[1].firstChild, first[1].textContent.length);
  });
  await expect(paragraphs.first().getByRole("button", { name: /Tra cụm/ })).toBeVisible();
  await paragraphs.first().getByRole("button", { name: "Tô sáng phần đã chọn" }).click();
  await expect(paragraphs.first().locator(".reader-annotations mark")).toContainText("On Friday");
  await page.evaluate(() => window.getSelection()?.removeAllRanges());

  await paragraphs.nth(1).getByRole("button", { name: "Ghi chú đoạn 2" }).click();
  await page.getByRole("textbox", { name: "Ghi chú" }).fill("Ghi nhớ cách dùng từ.");
  await page.getByRole("button", { name: "Lưu ghi chú" }).click();
  await expect(paragraphs.nth(1).locator(".reader-annotations")).toContainText("Ghi nhớ cách dùng từ.");
  await expect.poll(() => page.evaluate(() => CSS.highlights.get("article-annotations")?.size)).toBe(2);
  await paragraphs.nth(1).getByRole("button", { name: "Đánh dấu" }).click();
  await page.reload();
  await expect(reader).toHaveAttribute("data-paper", "sepia");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(150);
  await expect(paragraphs.nth(1).locator(".reader-annotations")).toContainText("Ghi nhớ cách dùng từ.");

  await page.getByRole("button", { name: "Tìm trong bài" }).click();
  await page.getByRole("searchbox", { name: "Tìm từ trong bài" }).fill("bread");
  await page.getByRole("button", { name: "Tìm tiếp" }).click();
  await expect(reader.locator(".reader-search output, .reader-search [role=status]")).toHaveText(/1\/\d+ đoạn/);
  await page.getByRole("button", { name: "Tìm trong bài" }).click();

  const targets = reader.locator(".reader-targets");
  await targets.locator("summary").click();
  const checkboxes = targets.getByRole("checkbox");
  const savedBefore = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("englishflow.v1")).saved).length);
  await checkboxes.first().check();
  await targets.getByRole("button", { name: "Lưu mục đã chọn" }).click();
  await expect(checkboxes.first()).not.toBeChecked();
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("englishflow.v1")).saved).length)).toBe(savedBefore + 1);
  await page.getByRole("button", { name: "Kiểm tra đọc hiểu" }).click();
  const quiz = reader.locator(".quiz-panel");
  while (await quiz.count()) {
    await quiz.locator(".answer").first().click();
    await quiz.getByRole("button", { name: "Kiểm tra", exact: true }).click();
    await quiz.getByRole("button", { name: /Câu tiếp theo|Xem kết quả/ }).click();
  }
  await expect(reader.locator(".article-reader-quiz")).toContainText("Lần gần nhất");
  await page.reload();
  await expect(reader.locator(".article-reader-quiz")).toContainText("Lần gần nhất");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  await desktop.goto(url);
  await expect(desktop.locator(".article-reader h1")).toBeVisible();
  await desktop.screenshot({ path: out + "/desktop.png" });
  expect(await desktop.evaluate(() => document.documentElement.scrollWidth)).toBe(1440);
  console.log("PASS: article audio, translation, reader settings, notes, position, search, selective vocabulary, quiz and responsive width");
} finally {
  await browser.close();
}
