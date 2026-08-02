const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/locanto\.com\/g\/post/.test(p.url())) || ctx.pages().find(p=>/locanto\.com/.test(p.url()));
  if(!page){console.log("no locanto tab");return;}
  await sleep(800);
  // click "Jobs" category
  const jobs=page.getByText(/^Jobs$/).first();
  if(await jobs.count()){ await jobs.click().catch(()=>{}); await sleep(2500); }
  console.log("URL:", page.url());
  const info=await page.evaluate(()=>{
    const subs=[]; document.querySelectorAll('a,button,li,label').forEach(el=>{
      const t=(el.innerText||"").replace(/\s+/g," ").trim();
      if(t && t.length<45 && /labor|cleaning|handyman|domestic|other job|general|gig|skilled|trade|household|offer/i.test(t)) subs.push(t);
    });
    const fields=[]; document.querySelectorAll('input,select,textarea').forEach(el=>{
      const n=el.name||el.id||""; if(n) fields.push(el.tagName.toLowerCase()+"["+n+"]");
    });
    return {subcats:[...new Set(subs)].slice(0,25), fields:[...new Set(fields)].slice(0,30)};
  }).catch(e=>({err:e.message}));
  console.log(JSON.stringify(info,null,1));
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
