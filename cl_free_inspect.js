const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/classifiedads\.com/.test(p.url())) || (await ctx.newPage());
  await sleep(1000);
  console.log("URL:", page.url());
  console.log("TITLE:", await page.title().catch(()=>"?"));
  // find a "post" link/button
  const links=await page.evaluate(()=>{
    const out=[];
    document.querySelectorAll('a').forEach(a=>{
      const t=(a.innerText||"").replace(/\s+/g," ").trim();
      if(/post/i.test(t) && t.length<40) out.push(t+" -> "+a.href);
    });
    return [...new Set(out)].slice(0,15).join("\n");
  }).catch(e=>"(err) "+e.message);
  console.log("---- post links ----");
  console.log(links);
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
