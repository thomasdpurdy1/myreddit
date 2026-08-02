// Inspect the ClassifiedAds post tab: list all selects (name + selected + options)
// and location-ish inputs (name + current value), so we can fix Location/subcategory.
const { chromium } = require("playwright-core");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx = b.contexts()[0];
  const page = ctx.pages().find(p => /classifiedads\.com\/post/.test(p.url()));
  if (!page) { console.log("NO classifiedads post tab open"); return; }
  await sleep(500);
  const data = await page.evaluate(() => {
    const selects = [...document.querySelectorAll('select')].map(s => ({
      name: s.name || s.id, selected: s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : "",
      options: [...s.options].map(o => o.text).slice(0, 26),
    }));
    const inputs = [...document.querySelectorAll('input')].filter(i => /loc|city|zip|area|region/i.test(i.name || i.id || i.placeholder || "")).map(i => ({
      name: i.name || i.id, ph: i.placeholder || "", value: i.value,
    }));
    return { selects, inputs };
  });
  console.log(JSON.stringify(data, null, 1));
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
