const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/locanto\.com\/g\/post/.test(p.url())) || ctx.pages().find(p=>/locanto\.com/.test(p.url()));
  if(!page){console.log("no locanto tab");return;}
  await sleep(2000);
  console.log("URL:", page.url());
  console.log("TITLE:", await page.title().catch(()=>"?"));
  const info=await page.evaluate(()=>{
    const cats=[]; document.querySelectorAll('a,button,li,label,h2,h3').forEach(el=>{
      const t=(el.innerText||"").replace(/\s+/g," ").trim();
      if(t && t.length<40 && /job|labor|cleaning|service|gig|handyman|domestic/i.test(t)) cats.push(t);
    });
    const fields=[]; document.querySelectorAll('input,select,textarea').forEach(el=>{
      const n=el.name||el.id||""; if(n) fields.push(el.tagName.toLowerCase()+"["+n+"]");
    });
    return {cats:[...new Set(cats)].slice(0,25), fields:[...new Set(fields)].slice(0,25),
      head:document.body.innerText.replace(/\s+/g," ").slice(0,160)};
  }).catch(e=>({err:e.message}));
  console.log(JSON.stringify(info,null,1));
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
