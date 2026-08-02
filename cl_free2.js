const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/classifiedads\.com/.test(p.url())) || (await ctx.newPage());
  // try navigating straight to the post page
  await page.goto("https://www.classifiedads.com/post.php",{waitUntil:"domcontentloaded",timeout:30000}).catch(()=>{});
  await sleep(2000);
  console.log("URL:", page.url());
  console.log("TITLE:", await page.title().catch(()=>"?"));
  const body=await page.evaluate(()=>document.body.innerText.replace(/\s+/g," ").trim().slice(0,500)).catch(e=>"(err) "+e.message);
  console.log("---- body preview ----\n"+body);
}) ().catch(e=>{console.error("ERR",e.message);process.exit(1)});
