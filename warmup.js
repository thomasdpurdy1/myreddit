// One-off Reddit warm-up: attaches to the already-running, logged-in Chrome on
// the CDP debug port (9222) and, human-paced, visits a handful of subreddits,
// joins them, and skims the home feed for ~10 minutes total. It does NOT post.
// Mirrors the gentle pacing of browser_read.js / browser_post.js.
const { chromium } = require("playwright-core");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);

const SUBS = ["KeyWest", "florida", "boating", "fishing", "sailing", "forhire", "slavelabour", "DoneDirtCheap"];

async function humanIdle(page) {
  try {
    for (let i = 0; i < rand(2, 4); i++) {
      await page.mouse.move(rand(120, 900), rand(140, 600), { steps: Math.round(rand(5, 15)) });
      await sleep(rand(150, 500));
    }
    await page.mouse.wheel(0, rand(200, 600)); await sleep(rand(600, 1400));
    await page.mouse.wheel(0, rand(200, 700)); await sleep(rand(600, 1400));
    await page.mouse.wheel(0, -rand(80, 260)); await sleep(rand(400, 900));
  } catch {}
}

(async () => {
  const b = await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx = b.contexts()[0];
  const page = await ctx.newPage();
  const start = Date.now();
  for (const sub of SUBS) {
    process.stderr.write(`\n[${new Date().toISOString().slice(11, 19)}] visiting r/${sub} … `);
    try {
      await page.goto(`https://www.reddit.com/r/${sub}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    } catch (e) { process.stderr.write(`(load slow: ${e.message.slice(0, 40)}) `); }
    await sleep(rand(1500, 2800));
    await humanIdle(page);
    let joined = "no-button";
    try {
      const joinBtn = page.locator('shreddit-join-button button, button:has-text("Join")').first();
      if (await joinBtn.count()) {
        const label = (await joinBtn.innerText().catch(() => "")).trim().toLowerCase();
        if (label.includes("join")) {
          await joinBtn.scrollIntoViewIfNeeded().catch(() => {});
          await sleep(rand(400, 900));
          await joinBtn.click().catch(() => {});
          joined = "JOINED";
          await sleep(rand(800, 1600));
        } else { joined = `already(${label || "?"})`; }
      }
    } catch (e) { joined = "err:" + e.message.slice(0, 30); }
    process.stderr.write(`-> ${joined}`);
    await humanIdle(page);
    await sleep(rand(3000, 7000));
  }
  process.stderr.write(`\n\n[subs done in ${Math.round((Date.now() - start) / 1000)}s] browsing home feed to round out time…\n`);
  await page.goto("https://www.reddit.com/", { waitUntil: "domcontentloaded", timeout: 30000 }).catch(() => {});
  while ((Date.now() - start) / 1000 < 600) {
    await humanIdle(page);
    await sleep(rand(4000, 9000));
    process.stderr.write(`  …${Math.round(Math.max(0, 600 - (Date.now() - start) / 1000))}s left of warm-up\n`);
  }
  process.stderr.write(`\n✅ Warm-up complete (~${Math.round((Date.now() - start) / 1000)}s).\n`);
  await page.close();
  await b.close();
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
