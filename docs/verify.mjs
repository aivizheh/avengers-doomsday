import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 360));
});
const url = process.env.TEST_URL || "http://127.0.0.1:5173";
fs.mkdirSync("docs/screenshots", { recursive: true });
await page.goto(url);
await page.waitForFunction(
  () => document.documentElement.dataset.scene === "ready",
);
await page.waitForTimeout(1900);
console.log("renderer", await page.locator("html").getAttribute("data-scene"));
await page.screenshot({ path: "docs/screenshots/desktop.png" });
await page.getByRole("link", { name: "ENTER EXPERIENCE" }).click();
await page.waitForTimeout(1600);
for (let i = 1; i <= 5; i++) {
  await page.evaluate((i) => {
    let el = document.getElementById("ch" + i);
    window.scrollTo(
      0,
      el.offsetTop +
        (i === 1 ? 0.32 : i === 2 ? 0.13 : i === 4 ? 0.55 : 0.04) *
          el.clientHeight,
    );
  }, i);
  await page.waitForTimeout(i === 3 ? 1600 : 650);
  await page.screenshot({
    path: "docs/screenshots/chapter-" + (i + 1) + ".jpg",
    quality: 83,
  });
  if (i === 3) {
    await page.getByRole("button", { name: "Next character" }).click();
    await page.getByRole("heading", { name: "Magneto" }).waitFor();
  }
}
await page.getByRole("button", { name: "REPLAY EXPERIENCE" }).focus();
await page.keyboard.press("Enter");
await page.waitForTimeout(1400);
await page.getByRole("button", { name: "CHAPTERS", exact: true }).click();
await page.keyboard.press("Escape");
await page.getByRole("button", { name: "SOUND OFF" }).click();
await page.getByRole("button", { name: "SOUND ON" }).click();
await page.setViewportSize({ width: 390, height: 844 });
await page.evaluate(() => scrollTo(0, 0));
await page.waitForTimeout(800);
await page.screenshot({ path: "docs/screenshots/mobile.png" });
await page.emulateMedia({ reducedMotion: "reduce" });
await page.waitForTimeout(300);
console.log(
  "mobile overflow",
  await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
  "errors",
  errors,
);
const fallback = await browser.newContext({ javaScriptEnabled: false });
const staticPage = await fallback.newPage();
await staticPage.goto(url);
await staticPage.getByRole("link", { name: "Enter the experience" }).click();
console.log("static target", new URL(staticPage.url()).hash);
await browser.close();
if (errors.length) process.exitCode = 1;
