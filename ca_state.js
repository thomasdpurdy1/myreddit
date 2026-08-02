const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/classifiedads\.com\/post/.test(p.url()));
  if(!page){console.log("NO ClassifiedAds post tab");return;}
  await sleep(500);
  const s=await page.evaluate(()=>{
    const v=(sel)=>{const e=document.querySelector(sel);return e?(e.value||e.innerText||"").slice(0,40):"(missing)";};
    const cat=document.querySelector('select[name="category"]');
    const loc=document.querySelector('input[name="location"]');
    return {
      title:v('input[name="title"]'),
      category: cat?cat.options[cat.selectedIndex].text:"(no cat select)",
      location: loc?loc.value:"(no location input)",
      city:v('input[name="city"]'), zip:v('input[name="zip"]'),
      phone:v('input[name="phone"]'),
      hasCaptcha: !!document.querySelector('input[name="captchacode"]'),
      hasTerms: !!document.querySelector('input[name="checkbox_terms"]'),
    };
  }).catch(e=>({err:e.message}));
  console.log(JSON.stringify(s,null,1));
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
