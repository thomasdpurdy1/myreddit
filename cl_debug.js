const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const cl=ctx.pages().filter(p=>/classifiedads\.com/.test(p.url()));
  console.log("classifiedads tabs:", cl.length);
  for(const p of cl) console.log("  url:", p.url());
  const page=cl[0]; if(!page){console.log("no CA tab");return;}
  await sleep(500);
  const info=await page.evaluate(()=>({
    selects:document.querySelectorAll('select').length,
    inputs:document.querySelectorAll('input').length,
    textareas:document.querySelectorAll('textarea').length,
    iframes:document.querySelectorAll('iframe').length,
    catOptions:[...(document.querySelector('select[name="category"]')?.options||[])].map(o=>o.text).slice(0,10),
    bodyhead:document.body.innerText.replace(/\s+/g," ").slice(0,160),
  }));
  console.log(JSON.stringify(info,null,1));
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
