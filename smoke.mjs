import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await browser.newPage({ viewport: { width: 1380, height: 940 } });
  const errors = [];
  p.on("console", (m) => {
    if (m.type() === "error" || m.text().startsWith("OpenUI parser"))
      errors.push(m.text());
    if (["warning", "error"].includes(m.type()))
      console.log(m.text().slice(0, 220));
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://127.0.0.1:3147/");
  const snap = async (name) => {
    await p.waitForTimeout(450);
    console.log(name, (await p.locator("body").innerText()).slice(0, 500));
    await p.screenshot({ path: "/tmp/" + name + ".png" });
  };
  await snap("start");
  await p.locator(".toolbar button").nth(1).click();
  assert.equal(await p.locator(".grid article").count(), 1);
  await p.locator(".toolbar button").first().click();
  await p.locator(".pill").click();
  assert.match(await p.locator("aside").innerText(), /search1api/);
  await p.locator(".pill").click();
  await p.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await p.setViewportSize({ width: 1380, height: 940 });
  if (process.argv[2]) {
    const click = async (sel, name) => {
      let response = p.waitForResponse((r) => r.url().endsWith("/api/scout"), {
        timeout: 65000,
      });
      await p.locator(sel).first().click({ timeout: 9000 });
      let r = await response;
      let lines = (await r.text()).trim().split("\n").map(JSON.parse);
      console.log(
        name,
        lines[3]?.trace?.stage,
        lines.filter((x) => x.token).length,
        lines.at(-1)?.done,
      );
      assert.equal(lines.at(-1)?.done, true);
      assert.ok(lines.some((x) => x.trace?.stage === "Complete"));
      assert.ok(lines.some((x) => x.token));
      await snap(name);
    };
    await click(".chips button:nth-child(2)", "audit");
    await click(".actions button:last-child", "plan");
    await p.locator("input[type=checkbox]").first().check();
    await click(".chips button:first-child", "board");
    await p.locator(".switch button:last-child").click();
    assert.ok(await p.locator("tbody tr").count());
    if (process.argv[2] === "all") {
      await click("tbody .actions button:first-child", "inspect");
      await click(".detail .actions button:first-child", "compare");
    }
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await browser.close();
}
