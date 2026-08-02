const fs=require("fs");
const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const desc=fs.readFileSync("craigslist/cl_description_email.txt","utf8").trim();
const TITLE="Reliable helper wanted for odd jobs (yard, cleaning, handyman, moving)";
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/locanto\.com/.test(p.url())) || (await ctx.newPage());
  await sleep(1000);
  // ensure we're on the post form
  if(!/\/g\/post/.test(page.url()) || page.url().includes("login")){
    await page.goto("https://www.locanto.com/g/post/",{waitUntil:"domcontentloaded",timeout:30000}).catch(()=>{});
    await sleep(2500);
  }
  if(page.url().includes("login") || !(await page.locator('input[name="title"]').count())){
    console.log(JSON.stringify({loggedIn:false, url:page.url()}));
    return;
  }
  const setVal=async(sel,val)=>{const l=page.locator(sel).first(); if(await l.count()){await l.click().catch(()=>{}); await l.fill(val).catch(()=>{}); return true;} return false;};
  const r={
    title: await setVal('input[name="title"]',TITLE),
    desc: await setVal('textarea[name="description"]',desc),
    city: await setVal('input[name="mapCity"]',"San Francisco"),
    zip: await setVal('input[name="mapZip"]',"94102"),
  };
  console.log(JSON.stringify({loggedIn:true, filled:r}));
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
