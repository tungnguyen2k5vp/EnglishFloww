import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome", args:["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const base = process.env.TEST_BASE_URL ?? "http://127.0.0.1:4178";
const url = base + "/mobile.html#exercises/morning-audio:easy";
await mkdir("test-results/exercise-practice", { recursive: true });
try {
  for (const width of [360, 1280]) {
    const context = await browser.newContext({ viewport: { width, height: 860 }, permissions: ["microphone"] });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(url);
    const mode = page.getByRole("combobox", { name: "Dạng bài", exact: true });
    await expect(mode.locator("option")).toHaveCount(5);
    const gap = page.locator(".gap-article input");
    await expect(gap.first()).toBeVisible();
    const count = await gap.count();
    await page.screenshot({ path: `test-results/exercise-practice/${width}-gap.png` });
    await page.evaluate(() => localStorage.setItem("englishflow.exercise.v1.morning-audio:easy.gap", JSON.stringify({
      id: crypto.randomUUID(), answers: { 0: "legacy draft" }, index: 0, revealed: false,
    })));
    await page.reload();
    await expect(gap.first()).toHaveValue("legacy draft");
    assert.equal(await page.evaluate(() => localStorage.getItem("englishflow.exercise.v1.morning-audio:easy.gap")), null);
    await gap.first().fill("draft");
    await mode.selectOption("phrase");
    await expect(gap.first()).toHaveAttribute("aria-label", /Cụm từ/);
    await mode.selectOption("gap");
    await expect(gap.first()).toHaveValue("draft");
    await page.reload();
    await expect(gap.first()).toHaveValue("draft");
    for (const input of await gap.all()) await input.fill("incorrect");
    await page.getByRole("button", { name: "Kiểm tra", exact: true }).click();
    await expect(page.locator(".exercise-result")).toContainText("Đúng 0/");
    await page.reload();
    await expect(page.locator(".exercise-result")).toContainText("Đúng 0/");
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("englishflow.v1")).events.filter(e => e.target === "morning-audio:easy:gap").length), 1);
    await page.getByRole("button", { name: "Làm lại", exact: true }).click();
    await expect(gap.first()).toHaveValue("");
    await mode.selectOption("transcript");
    await expect(page.getByRole("heading", { name: "Câu hỏi đọc hiểu" })).toBeVisible();
    await page.getByRole("radio", { name: "Takes a break" }).check();
    await page.getByRole("button", { name: "Kiểm tra", exact: true }).click();
    await expect(page.locator(".exercise-result")).toContainText("Đúng 1/1");
    await mode.selectOption("dictation");
    const audio = page.locator(".audio-dock audio");
    await expect.poll(() => audio.evaluate(el => el.readyState)).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Nghe đoạn 2", exact: true }).click();
    await expect.poll(() => audio.evaluate(el => el.currentTime)).toBeGreaterThanOrEqual(8);
    await expect(page.getByRole("textbox", { name: /^Đoạn/ })).toHaveCount(4);
    await page.getByRole("button", { name: "Hiện đáp án", exact: true }).click();
    await expect(page.locator(".exercise-key").first()).toContainText("Every morning");
    await mode.selectOption("shadow");
    await page.screenshot({ path: `test-results/exercise-practice/${width}-shadow.png` });
    await page.getByRole("button", { name: "Ghi âm", exact: true }).click();
    await expect(page.getByRole("button", { name: "Dừng ghi âm", exact: true })).toBeVisible();
    await expect.poll(() => audio.evaluate(el => el.paused)).toBe(true);
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: "Dừng ghi âm", exact: true }).click();
    await expect(page.getByRole("button", { name: "Nghe bản ghi", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Nghe bản ghi", exact: true }).click();
    await expect(page.getByRole("button", { name: "Dừng nghe", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Đoạn tiếp", exact: true }).click();
    await page.reload();
    await expect(page.locator(".exercise-shadow")).toContainText("Đoạn 2/4");
    for (let segment = 2; segment <= 4; segment++) {
      await page.getByRole("button", { name: "Ghi âm", exact: true }).click();
      await expect(page.getByRole("button", { name: "Dừng ghi âm", exact: true })).toBeVisible();
      await page.waitForTimeout(650);
      await page.getByRole("button", { name: "Dừng ghi âm", exact: true }).click();
      const advance = segment === 4 ? "Hoàn thành" : "Đoạn tiếp";
      await page.getByRole("button", { name: advance, exact: true }).click();
    }
    await expect(page.locator(".exercise-result")).toContainText("Đã hoàn thành bài tập");
    await page.reload();
    await expect(page.locator(".exercise-result")).toContainText("Đã hoàn thành bài tập");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.goto(base + "/mobile.html#settings");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Xuất toàn bộ dữ liệu", exact: true }).click(),
    ]);
    const backup = await readFile(await download.path());
    assert.ok(JSON.parse(backup.toString()).exerciseDrafts["morning-audio:easy.shadow"]);
    const restored = await browser.newContext({ viewport: { width, height: 860 } });
    try {
      const target = await restored.newPage();
      await target.goto(base + "/mobile.html#settings");
      await target.getByLabel("Khôi phục từ bản sao lưu").setInputFiles({ name: "exercise.json", mimeType: "application/json", buffer: backup });
      await target.getByRole("button", { name: "Thay thế bằng bản sao lưu", exact: true }).click();
      await target.goto(url);
      await expect(target.locator(".exercise-result")).toContainText("Đã hoàn thành bài tập");
    } finally {
      await restored.close();
    }
    await page.goto(url.replace(":easy", ":hard"));
    await expect.poll(() => gap.count()).toBeGreaterThan(count);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`PASS exercise modes, grading, audio, microphone, storage at ${width}px`);
  }
} finally {
  await browser.close();
}

