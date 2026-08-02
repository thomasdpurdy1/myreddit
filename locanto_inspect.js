// Inspect Locanto's post flow: find the current URL, any post link, and the
// category/field structure so we know how to drive it.
const { chromium } = require("playwright-core");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx = b.contexts()[0];
  let page = ctx.pages().find(p => /locanto\.com/.test(p.url()));
  if (!page) { page = await ctx.newPage(); await page.goto("https://www.locanto.com/", { waitUntil: "domcontentloaded", timeout: 30000 }); }
  await sleep(2000);
  console.log("URL:", page.url());
  console.log("TITLE:", await page.title().catch(() => "?"));
  const info = await page.evaluate(() => {
    const links = [];
    document.querySelectorAll('a').forEach(a => {
      const t = (a.innerText || "").replace(/\s+/g, " ").trim();
      if (/post|free ad/i.test(t) && t.length < 30) links.push(t + " -> " + a.href);
    });
    const fields = [];
    document.querySelectorAll('input,select,textarea').forEach(el => {
      const n = el.name || el.id || ""; if (n) fields.push(el.tagName.toLowerCase() + "[" + n + "]" + (el.placeholder ? " ph='" + el.placeholder + "'" : ""));
    });
    return {
      postLinks: [...new Set(links)].slice(0, 8),
      fields: [...new Set(fields)].slice(0, 30),
      bodyhead: document.body.innerText.replace(/\s+/g, " ").slice(0, 200),
    };
  }).catch(e => ({ err: e.message }));
  console.log(JSON.stringify(info, null, 1));
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
