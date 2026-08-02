const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/locanto\.com/.test(p.url())) || (await ctx.newPage());
  await sleep(1200);
  const s=await page.evaluate(()=>{
    const t=document.body.innerText;
    return { url:location.href,
      loggedIn:/thomasdpurdy|My Ads|My Locanto/i.test(t),
      hasTitle:!!document.querySelector("input[name=title]"),
      hasDesc:!!document.querySelector("textarea[name=description]"),
      hasCity:!!document.querySelector("input[name=mapCity]") };
  }).catch(e=>({err:e.message}));
  console.log(JSON.stringify(s));
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
