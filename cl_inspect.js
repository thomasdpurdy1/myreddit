const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  // find the craigslist tab
  const pages=ctx.pages();
  let page=pages.find(p=>/craigslist\.org/.test(p.url()));
  if(!page){ page=await ctx.newPage(); await page.goto("https://post.craigslist.org/c/sfo",{waitUntil:"domcontentloaded",timeout:30000}); }
  await sleep(1500);
  console.log("URL:", page.url());
  const txt=await page.evaluate(()=>{
    // collect radio/label options and headings visible on the posting step
    const out=[];
    document.querySelectorAll('label, h1, h2, .pickbox, li').forEach(el=>{
      const t=(el.innerText||"").replace(/\s+/g," ").trim();
      if(t && t.length<80) out.push(t);
    });
    return out.slice(0,60).join("\n");
  }).catch(e=>"(read err) "+e.message);
  console.log("---- options on page ----");
  console.log(txt);
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
