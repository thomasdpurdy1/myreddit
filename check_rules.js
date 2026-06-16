// Read-only: pull each candidate sub's about.json + rules.json via the logged-in
// Chrome (CDP 9222), so we see public type + rules and can spot phone/contact bans.
const { chromium } = require("playwright-core");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const rand = (a,b)=>a+Math.random()*(b-a);

const SUBS = ["KeyWest","slavelabour","DoneDirtCheap","forhire","Miami","florida","ftlauderdale","tampa","Construction","HandymanBusiness","Gigs","WorkOnline","HungryArtists","Assistance","borrow"];
const BAN_RX = /(phone|personal info|contact info|no contact|email|doxx|personal information|telephone|number in)/i;

(async () => {
  const b = await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx = b.contexts()[0];
  const page = await ctx.newPage();
  for (const sub of SUBS) {
    let out = { sub, type:"?", subs:"?", phoneRuleHit:[], ruleCount:0, err:null };
    try {
      // about.json -> public/restricted/private + subscriber count
      await page.goto(`https://www.reddit.com/r/${sub}/about.json`, { waitUntil:"domcontentloaded", timeout:25000 });
      let txt = await page.evaluate(()=>document.body.innerText);
      const a = JSON.parse(txt).data || {};
      out.type = a.subreddit_type; out.subs = a.subscribers;
      await sleep(rand(700,1500));
      // rules.json -> scan rule text for phone/contact bans
      await page.goto(`https://www.reddit.com/r/${sub}/about/rules.json`, { waitUntil:"domcontentloaded", timeout:25000 });
      txt = await page.evaluate(()=>document.body.innerText);
      const rules = (JSON.parse(txt).rules)||[];
      out.ruleCount = rules.length;
      for (const r of rules) {
        const blob = `${r.short_name||""} :: ${r.description||""}`;
        if (BAN_RX.test(blob)) out.phoneRuleHit.push((r.short_name||"").slice(0,60));
      }
    } catch(e){ out.err = e.message.slice(0,60); }
    console.log(JSON.stringify(out));
    await sleep(rand(900,1800));   // gentle pacing between subs
  }
  await page.close(); await b.close();
})().catch(e=>{ console.error("ERR", e.message); process.exit(1); });
