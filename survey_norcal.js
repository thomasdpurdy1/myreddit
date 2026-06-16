const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const rand=(a,b)=>a+Math.random()*(b-a);
const SUBS=[
 "sanfrancisco","bayarea","AskSF","oakland","berkeley","sanjose","SiliconValley",
 "Sacramento","eastbay","southbay","bayareagigs","marincounty","santacruz",
 "Fremont","SanMateo","RedwoodCity","Hayward","Vallejo","Napa","sonoma",
 "Stockton","Modesto","norcal","NorthBay","peninsula","paloalto","Sunnyvale",
 "DalyCity","Richmond_CA","SantaRosa","Petaluma","Livermore","Concord","walnutcreek"
];
const SOLICIT=/(no advertis|no soliciti|no self.?promo|not a (bulletin|marketplace|classified)|no spam|no for ?hire|no job post|no services|no buying|no selling|no promotion)/i;
const PHONE=/(phone|personal info|contact info|no contact|telephone|personal information|doxx)/i;
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const page=await b.contexts()[0].newPage();
  for(const sub of SUBS){
    const o={sub,type:"?",subs:null,st:"?",solicit:[],phone:[]};
    try{
      await page.goto(`https://www.reddit.com/r/${sub}/about.json`,{waitUntil:"domcontentloaded",timeout:20000});
      const a=JSON.parse(await page.evaluate(()=>document.body.innerText)).data||{};
      if(a.subreddit_type===undefined){o.type="MISSING";console.log(JSON.stringify(o));await sleep(rand(500,900));continue;}
      o.type=a.subreddit_type;o.subs=a.subscribers;o.st=a.submission_type;
      await sleep(rand(450,850));
      await page.goto(`https://www.reddit.com/r/${sub}/about/rules.json`,{waitUntil:"domcontentloaded",timeout:20000});
      const rules=(JSON.parse(await page.evaluate(()=>document.body.innerText)).rules)||[];
      for(const r of rules){
        const blob=`${r.short_name||""} :: ${r.description||""}`;
        if(SOLICIT.test(blob))o.solicit.push((r.short_name||"").slice(0,34));
        if(PHONE.test(blob))o.phone.push((r.short_name||"").slice(0,34));
      }
    }catch(e){o.err=e.message.slice(0,30);}
    console.log(JSON.stringify(o));
    await sleep(rand(650,1200));
  }
  await page.close();
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
