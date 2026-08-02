const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/classifiedads\.com/.test(p.url()));
  if(!page){console.log("NO classifiedads tab");return;}
  console.log("URL:", page.url());
  console.log("TITLE:", await page.title().catch(()=>"?"));
  const body=await page.evaluate(()=>document.body.innerText.replace(/\s+/g," ").trim().slice(0,400)).catch(e=>"(err)"+e.message);
  console.log("BODY:", body);
  const selects=await page.evaluate(()=>document.querySelectorAll('select').length).catch(()=>0);
  const inputs=await page.evaluate(()=>document.querySelectorAll('input').length).catch(()=>0);
  console.log("selects:",selects,"inputs:",inputs);
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
