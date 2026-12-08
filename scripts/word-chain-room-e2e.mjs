import { chromium, expect } from "@playwright/test";

const base = process.env.TEST_BASE_URL ?? "http://127.0.0.1:5178";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const pages = await Promise.all([1, 2].map(() => browser.newPage({ viewport: { width: 390, height: 844 } })));
  const [host, guest] = pages;
  await Promise.all(pages.map(page => page.goto(base + "/mobile.html#games/online")));
  await host.getByRole("button", { name: "Tạo phòng mới" }).click();
  const code = host.locator(".wc-room-code strong");
  await expect(code).toHaveText(/^[A-F0-9]{12}$/);
  await guest.getByLabel("Hoặc nhập ID của bạn bè").fill(await code.textContent());
  await guest.getByRole("button", { name: "Tham gia phòng" }).click();

  const input = page => page.getByRole("textbox", { name: "Từ nối tiếp" });
  const move = async (player, observer) => {
    await expect(input(player)).toBeEnabled();
    await expect(input(observer)).toBeDisabled();
    await player.getByRole("button", { name: "Gợi ý từ trong bộ" }).click();
    const word = await input(player).inputValue();
    await player.getByRole("button", { name: "Gửi từ" }).click();
    await expect(observer.locator(".wc-history button").last()).toContainText(word);
  };
  await move(host, guest);
  await move(guest, host);
  await host.getByRole("button", { name: "Rời ván", exact: true }).click();
  await host.getByRole("dialog").getByRole("button", { name: "Rời ván" }).click();
  await expect(guest.locator(".wc-result")).toContainText("Bạn thắng!");
  console.log("PASS: separate browser sessions create and join a real room, alternate turns, and synchronize the result");
} finally {
  await browser.close();
}
