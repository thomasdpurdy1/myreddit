const fs=require("fs");
const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const desc=fs.readFileSync("craigslist/cl_description.txt","utf8").trim();
const TITLE="Reliable helper wanted for odd jobs (yard, cleaning, handyman, moving)";
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/locanto\.com\/g\/post/.test(p.url())) || ctx.pages().find(p=>/locanto\.com/.test(p.url()));
  if(!page){console.log("no locanto tab");return;}
  await sleep(600);
  const setVal=async(sel,val)=>{const l=page.locator(sel).first(); if(await l.count()){ await l.click().catch(()=>{}); await l.fill(val).catch(()=>{}); return true;} return false;};
  console.log("title:", await setVal('input[name="title"]',TITLE));
  console.log("desc:", await setVal('textarea[name="description"]',desc));
  console.log("mapCity:", await setVal('input[name="mapCity"]',"San Francisco"));
  console.log("mapZip:", await setVal('input[name="mapZip"]',"94102"));
  await sleep(400);
  console.log("\n>>> filled title/description/city/zip on Locanto.");
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
