// Read-only lead puller: fetch "For Hire" posts (people advertising themselves)
// from r/forhire + sibling subs via the logged-in browser, extract stated contact
// info (Telegram flagged specially), save to a leads file. Gentle pacing.
const fs = require("fs");
const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const rand=(a,b)=>a+Math.random()*(b-a);

const SUBS=["forhire","freelance_forhire","jobbit","HungryArtists","slavelabour"];
const reTG = /(?:t\.me\/[A-Za-z0-9_]{3,}|telegram[:\s@]*@?[A-Za-z0-9_]{4,}|\btg[:\s@]+@?[A-Za-z0-9_]{4,})/i;
const reEmail = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const reDiscord = /(?:discord[:\s]*)?[A-Za-z0-9_.]{2,32}#\d{4}|discord[:\s]+[A-Za-z0-9_.]{2,}/i;

(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const page=await b.contexts()[0].newPage();
  const leads=[];
  for(const sub of SUBS){
    try{
      await page.goto(`https://www.reddit.com/r/${sub}/new.json?limit=100`,{waitUntil:"domcontentloaded",timeout:25000});
      const txt=await page.evaluate(()=>document.body.innerText);
      const kids=(JSON.parse(txt).data.children)||[];
      for(const c of kids){
        const d=c.data;
        const flair=(d.link_flair_text||"").toLowerCase();
        const title=(d.title||"");
        // "For Hire" = person offering their services (not "Hiring")
        const isForHire = flair.includes("for hire") || /\[\s*for hire\s*\]/i.test(title);
        if(!isForHire) continue;
        const body=(d.selftext||"");
        const tg=(body.match(reTG)||title.match(reTG)||[])[0]||null;
        const email=(body.match(reEmail)||[])[0]||null;
        const discord=(body.match(reDiscord)||[])[0]||null;
        leads.push({
          sub, author:d.author, title:title.slice(0,120),
          telegram:tg, email, discord,
          permalink:"https://www.reddit.com"+d.permalink,
          age_h:+(((Date.now()/1000)-d.created_utc)/3600).toFixed(1),
        });
      }
    }catch(e){ console.error(`r/${sub} ERR ${e.message.slice(0,40)}`); }
    await sleep(rand(1800,3000));
  }
  fs.writeFileSync("jobs/leads_forhire.json", JSON.stringify(leads,null,2));
  const withTG = leads.filter(l=>l.telegram);
  console.log(`TOTAL For-Hire leads: ${leads.length}`);
  console.log(`  with Telegram: ${withTG.length} | with email: ${leads.filter(l=>l.email).length} | with discord: ${leads.filter(l=>l.discord).length}`);
  console.log(`\n=== Leads that list TELEGRAM (your channel) ===`);
  for(const l of withTG) console.log(`  u/${l.author} [${l.sub}] TG:${l.telegram}\n     ${l.title}\n     ${l.permalink}`);
  console.log(`\nSaved all ${leads.length} to jobs/leads_forhire.json`);
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
