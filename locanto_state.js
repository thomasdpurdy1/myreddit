const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/locanto\.com\/g\/post/.test(p.url()));
  if(!page){console.log("NO locanto post tab");return;}
  await sleep(500);
  const s=await page.evaluate(()=>{
    const v=(sel)=>{const e=document.querySelector(sel);return e?(e.value||"").slice(0,50):"(missing)";};
    return { url:location.href,
      title:v('input[name="title"]'), desc:v('textarea[name="description"]'),
      city:v('input[name="mapCity"]'), zip:v('input[name="mapZip"]'),
      inputs:document.querySelectorAll('input').length };
  }).catch(e=>({err:e.message}));
  console.log(JSON.stringify(s,null,1));
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
