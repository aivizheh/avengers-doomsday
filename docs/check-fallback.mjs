import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const url = process.env.TEST_URL || "http://127.0.0.1:5173";
const page = await browser.newPage({
  viewport: { width: 1280, height: 800 },
  reducedMotion: "reduce",
});
await page.clock.setFixedTime(new Date(2026, 11, 19));
await page.goto(url);
await page.waitForFunction(
  () => document.documentElement.dataset.scene === "ready",
);
await page.addStyleTag({
  content: "header,footer,aside,main .copy,.wash{opacity:0}",
});
for (const i of [1, 2, 4, 5]) {
  await page.evaluate(
    (i) => document.getElementById("ch" + i).scrollIntoView(),
    i,
  );
  await page.waitForTimeout(400);
  await page.screenshot({ path: "public/art/still" + i + ".jpg", quality: 82 });
}
await page.waitForTimeout(100);
if (!(await page.getByText("Doomsday has arrived.").count()))
  throw Error("Release message missing");
await page.close();
const fb = await browser.newPage();
await fb.route("**/Stage.tsx*", (route) => route.abort());
await fb.goto(url);
await fb.waitForFunction(
  () => document.documentElement.dataset.scene === "fallback",
);
await fb.getByRole("link", { name: "ENTER EXPERIENCE" }).click();
await fb.waitForTimeout(1300);
if (await fb.evaluate(() => scrollY < innerHeight * 0.8))
  throw Error("Fallback navigation failed");
console.log("Release rollover and module failure navigation passed");
await browser.close();
