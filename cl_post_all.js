// Self-contained: open ClassifiedAds.com post form, choose Jobs, fill all text
// + contact fields, then STOP (CAPTCHA, Terms, Submit, and email verification
// are the user's). One run so page state stays consistent.
const fs = require("fs");
const { chromium } = require("playwright-core");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const desc = fs.readFileSync("craigslist/cl_description.txt", "utf8").trim();
const TITLE = "Reliable helper wanted for odd jobs (yard, cleaning, handyman)";
(async () => {
  const b = await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx = b.contexts()[0];
  const page = await ctx.newPage();
  console.log("opening post form…");
  await page.goto("https://www.classifiedads.com/post.php", { waitUntil: "domcontentloaded", timeout: 35000 });
  await sleep(2500);

  const pickSel = async (name, rx) => {
    const s = page.locator(`select[name="${name}"]`).first();
    if (!(await s.count())) return "no-select";
    const opts = await s.evaluate(el => [...el.options].map(o => ({ v: o.value, t: o.text })));
    const m = opts.find(o => rx.test(o.t));
    if (m) { await s.selectOption(m.v).catch(() => {}); return "picked:" + m.t; }
    return "opts:" + opts.map(o => o.t).join("|").slice(0, 140);
  };
  const setVal = async (sel, val) => { const l = page.locator(sel).first(); if (await l.count()) { await l.fill(val).catch(() => {}); return true; } return false; };

  console.log("category:", await pickSel("category", /^jobs?$/i));
  // wait for the Jobs fields to render
  await page.locator('input[name="title"]').first().waitFor({ state: "visible", timeout: 12000 }).catch(() => {});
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
  await sleep(400);
  console.log("\n>>> FILLED. Now in your Chrome: solve the CAPTCHA, check the Terms box, click Submit, then confirm via the email link.");
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
