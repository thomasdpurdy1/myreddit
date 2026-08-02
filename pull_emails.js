// Read-only: scan more "For Hire / available for work" subs for people who
// PUBLICLY posted an email, so you can reach out 1:1. Merges with the existing
// leads file. Gentle pacing. Does NOT contact anyone.
const fs = require("fs");
const { chromium } = require("playwright-core");
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);

const SUBS = ["forhire","freelance_forhire","jobbit","DoneDirtCheap","slavelabour",
  "WorkOnline","VirtualAssistant","hireaVA","B2BForHire","DesignJobs",
  "HireaWriter","HireanEditor","ProJoB","jobbit"];
const reEmail = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

(async () => {
  const b = await chromium.connectOverCDP("http://127.0.0.1:9222");
  const page = await b.contexts()[0].newPage();
  const found = [];
  for (const sub of [...new Set(SUBS)]) {
    try {
      await page.goto(`https://www.reddit.com/r/${sub}/new.json?limit=100`, { waitUntil: "domcontentloaded", timeout: 25000 });
      const txt = await page.evaluate(() => document.body.innerText);
      const kids = (JSON.parse(txt).data.children) || [];
      let hits = 0;
      for (const c of kids) {
        const d = c.data;
        const flair = (d.link_flair_text || "").toLowerCase();
        const title = d.title || "";
        const isForHire = flair.includes("for hire") || /\[\s*for hire\s*\]|available for (work|hire)|looking for work/i.test(title);
        if (!isForHire) continue;
        const email = ((d.selftext || "").match(reEmail) || [])[0] || null;
        if (!email) continue;
        found.push({ sub, author: d.author, email, title: title.slice(0, 90),
          permalink: "https://www.reddit.com" + d.permalink });
        hits++;
      }
      console.error(`r/${sub}: ${hits} email(s)`);
    } catch (e) { console.error(`r/${sub} ERR ${e.message.slice(0, 40)}`); }
    await sleep(rand(1800, 3200));
  }
  // merge with any existing email leads
  let prev = [];
  try { prev = JSON.parse(fs.readFileSync("jobs/leads_forhire.json", "utf8")).filter(l => l.email)
    .map(l => ({ sub: l.sub, author: l.author, email: l.email, title: l.title, permalink: l.permalink })); } catch {}
  const all = [...prev, ...found];
  const seen = new Set(); const dedup = [];
  for (const l of all) { const k = l.email.toLowerCase(); if (seen.has(k)) continue; seen.add(k); dedup.push(l); }
  fs.writeFileSync("jobs/leads_emails.json", JSON.stringify(dedup, null, 2));
  console.log(`\n=== ${dedup.length} unique emails (saved to jobs/leads_emails.json) ===`);
  for (const l of dedup) console.log(`  ${l.email}  — u/${l.author} [${l.sub}]  ${l.title.slice(0,55)}`);
})().catch(e => { console.error("ERR", e.message); process.exit(1); });
