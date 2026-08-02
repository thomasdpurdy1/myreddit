// Pre-fill the ClassifiedAds.com "Jobs" post form (user-confirmed site). Fills
// the text/contact fields and stops — CAPTCHA, Terms checkbox, and Submit are
// left for the user, and email verification happens in their inbox afterward.
const fs = require("fs");
const { chromium } = require("playwright-core");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const desc = fs.readFileSync("craigslist/cl_description.txt", "utf8").trim();
const TITLE = "Reliable helper wanted for odd jobs (yard, cleaning, handyman)";
(async () => {
  const b = await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx = b.contexts()[0];
  const page = ctx.pages().find(p => /classifiedads\.com/.test(p.url())) || (await ctx.newPage());
  await sleep(600);
  const setVal = async (sel, val) => { const l = page.locator(sel).first(); if (await l.count()) { await l.fill(val).catch(() => {}); return true; } return false; };
  const pickSel = async (name, rx) => {
    const s = page.locator(`select[name="${name}"]`).first();
    if (!(await s.count())) return "no-select";
    const opts = await s.evaluate(el => [...el.options].map(o => ({ v: o.value, t: o.text })));
    const m = opts.find(o => rx.test(o.t));
    if (m) { await s.selectOption(m.v).catch(() => {}); return "picked:" + m.t; }
    return "opts:" + opts.map(o => o.t).join("|").slice(0, 120);
  };
  await pickSel("category", /job/i);
  await sleep(800);
  console.log("location:", await setVal('input[name="location"]', "San Francisco"));
  console.log("title:", await setVal('input[name="title"]', TITLE));
  console.log("price:", await setVal('input[name="price"]', "150"));
  console.log("desc:", await setVal('textarea[name="description"]', desc));
  console.log("fname:", await setVal('input[name="fname"]', "John"));
  console.log("email:", await setVal('input[name="email"]', "johnsaliva@zohomail.com"));
  console.log("email2:", await setVal('input[name="email2"]', "johnsaliva@zohomail.com"));
  console.log("phone:", await setVal('input[name="phone"]', "818 639 1654"));
  console.log("city:", await setVal('input[name="city"]', "San Francisco"));
  console.log("zip:", await setVal('input[name="zip"]', "94102"));
  console.log("seeking:", await pickSel("seeking", /offer|employ|hir|posting a job/i));
  console.log("time_length:", await pickSel("time_length", /.+/));
  await sleep(500);
  console.log("\n>>> FILLED. CAPTCHA + Terms checkbox + Submit are left for you.");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
