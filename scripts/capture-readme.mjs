import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const url = new URL(process.argv[2]);
if (url.hostname !== "127.0.0.1") assert.equal(url.protocol, "https:");
const browser = await chromium.launch();
try {
  await mkdir("docs/screenshots", { recursive: true });
  for (const [name, width, height] of [["desktop", 1440, 980], ["mobile", 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    const response = await page.goto(url.href);
    assert(response.ok());
    assert.match(await page.title(), /^Tea Signal/);
    const art = page.locator(".tea-card img");
    await art.waitFor({ state: "visible" });
    await art.evaluate(img => img.decode());
    await page.evaluate(() => document.fonts.ready);
    assert.doesNotMatch(await page.locator("body").innerText(), /snowtee/i);
    await page.screenshot({ path: `docs/screenshots/tea-${name}.png` });
    await page.close();
  }
  const readme = await readFile("README.md", "utf8");
  const section = `## Screenshots

![Tea Signal dashboard and scan controls](docs/screenshots/tea-desktop.png)

<details><summary>Mobile view</summary>

<img src="docs/screenshots/tea-mobile.png" width="390" alt="Tea Signal on a phone">

</details>`;
  await writeFile("README.md", readme.replace("<!-- captures -->", section));
} finally {
  await browser.close();
}
