// Advance the Craigslist flow one step: pick "city of san francisco" subarea,
// continue, then read the NEXT step's options so we can choose the FREE gig path.
const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/craigslist\.org/.test(p.url())) || (await ctx.newPage());
  console.log("before:", page.url());
  // pick "city of san francisco" radio (first match)
  const opt=page.locator('label:has-text("city of san francisco")').first();
  if(await opt.count()){ await opt.click().catch(()=>{}); await sleep(700); }
  // click continue
  const cont=page.locator('button:has-text("continue"), input[type="submit"][value*="continue" i]').first();
  if(await cont.count()){ await cont.click().catch(()=>{}); }
  await sleep(2500);
  console.log("after:", page.url());
  const opts=await page.evaluate(()=>{
    const out=[]; document.querySelectorAll('label, h1, h2, li').forEach(el=>{
      const t=(el.innerText||"").replace(/\s+/g," ").trim(); if(t&&t.length<90) out.push(t);
    }); return [...new Set(out)].slice(0,50).join("\n");
  }).catch(e=>"(err) "+e.message);
  console.log("---- next step options ----");
  console.log(opts);
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
