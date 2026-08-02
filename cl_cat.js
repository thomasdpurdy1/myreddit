const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=ctx.pages().find(p=>/classifiedads\.com/.test(p.url())) || (await ctx.newPage());
  await sleep(800);
  console.log("URL:", page.url());
  // Try native <select> first
  let picked=false;
  const sel=page.locator('select').first();
  if(await sel.count()){
    try{ await sel.selectOption({label:"Jobs"}); picked=true; }catch{}
    if(!picked){ try{ await sel.selectOption({value:/job/i}); picked=true; }catch{} }
  }
  // Fallback: custom dropdown
  if(!picked){
    const trig=page.locator(':text("Select category")').first();
    if(await trig.count()){ await trig.click().catch(()=>{}); await sleep(600);
      const j=page.locator(':text("Jobs")').first(); if(await j.count()){ await j.click().catch(()=>{}); picked=true; } }
  }
  console.log("picked Jobs:", picked);
  await sleep(2500);
  // read revealed fields (labels, inputs, selects)
  const fields=await page.evaluate(()=>{
    const out=[];
    document.querySelectorAll('label, select, input, textarea').forEach(el=>{
      const tag=el.tagName.toLowerCase();
      const name=el.name||el.id||"";
      const ph=el.placeholder||"";
      const lab=(el.innerText||"").replace(/\s+/g," ").trim();
      if(tag==='label' && lab && lab.length<50) out.push("label: "+lab);
      else if(tag!=='label') out.push(`${tag}[${name}]${ph?" ph='"+ph+"'":""}`);
    });
    return [...new Set(out)].slice(0,40).join("\n");
  }).catch(e=>"(err) "+e.message);
  console.log("---- fields now ----\n"+fields);
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
