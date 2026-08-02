// Read-only: pull recent posts from a couple of the user's interest subs and
// surface question-style threads that are EASY to answer genuinely (good warm-up
// targets). Prints title + short selftext + permalink + comment count.
const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const SUBS=["boating","fishing"];
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const page=await b.contexts()[0].newPage();
  for(const sub of SUBS){
    try{
      await page.goto(`https://www.reddit.com/r/${sub}/new.json?limit=25`,{waitUntil:"domcontentloaded",timeout:20000});
      const txt=await page.evaluate(()=>document.body.innerText);
      const children=(JSON.parse(txt).data.children)||[];
      console.log(`\n##### r/${sub} — recent threads #####`);
      for(const c of children){
        const d=c.data;
        if(d.stickied) continue;
        const q = /\?|how|what|best|recommend|advice|help|anyone|tips|which/i.test(d.title);
        if(!q) continue;                       // prefer question-style = easy to answer
        const body=(d.selftext||"").replace(/\s+/g," ").trim().slice(0,160);
        console.log(`\n  • ${d.title}`);
        if(body) console.log(`    ${body}`);
        console.log(`    comments:${d.num_comments}  age_h:${((Date.now()/1000-d.created_utc)/3600).toFixed(1)}  https://www.reddit.com${d.permalink}`);
      }
    }catch(e){console.log(`r/${sub} ERR ${e.message.slice(0,40)}`);}
    await sleep(1500);
  }
  await page.close();
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
