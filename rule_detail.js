const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const SUBS=["KeyWest","Miami","florida","slavelabour","DoneDirtCheap"];
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0]; const page=await ctx.newPage();
  for(const sub of SUBS){
    try{
      await page.goto(`https://www.reddit.com/r/${sub}/about/rules.json`,{waitUntil:"domcontentloaded",timeout:25000});
      const txt=await page.evaluate(()=>document.body.innerText);
      const rules=(JSON.parse(txt).rules)||[];
      console.log(`\n##### r/${sub} (${rules.length} rules) #####`);
      rules.forEach((r,i)=>{
        const d=(r.description||"").replace(/\s+/g," ").trim().slice(0,160);
        console.log(`  ${i+1}. ${r.short_name} — ${d}`);
      });
    }catch(e){ console.log(`r/${sub} ERR ${e.message.slice(0,50)}`); }
    await sleep(1200);
  }
  await page.close(); await b.close();
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
