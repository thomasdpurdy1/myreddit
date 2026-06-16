// Read-only survey: for each candidate sub pull about.json + rules.json and report
// type, subscribers, submission_type, restrict_posting, and whether any rule text
// bans phone/contact info or mentions a karma/age gate.
const { chromium } = require("playwright-core");
const sleep = (ms)=>new Promise(r=>setTimeout(r,ms));
const rand=(a,b)=>a+Math.random()*(b-a);

const SUBS = [
  // gig / hire / task subs
  "slavelabour","DoneDirtCheap","forhire","Jobs4Bitcoins","HungryArtists",
  "DesignJobs","HireaWriter","HireanEditor","VirtualAssistant","WorkOnline",
  "Gigs","UseMyReferral","ProBonoDesign","RandomActsOfGardening","Assistance",
  "RandomKindness","care","borrow","DoMyHomework","FreelanceWritersForHire",
  "B2BForHire","HomeServices","Handyman","HandymanBusiness","Flipping",
  "Odd_jobs","oddjobs","fiverr","Upwork","TaskRabbit",
];
const PHONE_BAN = /(phone|personal info|contact info|no contact|telephone|personal information|don.?t share.*(number|contact)|no doxx)/i;
const KARMA_GATE = /(karma|account age|days old|account must be|new account|minimum.*karma|aged account)/i;

(async () => {
  const b = await chromium.connectOverCDP("http://127.0.0.1:9222");
  const page = await b.contexts()[0].newPage();
  const results = [];
  for (const sub of SUBS) {
    const o = { sub, type:"?", subs:null, st:"?", restrict:null, phoneBan:[], karmaHint:[], exists:true };
    try {
      await page.goto(`https://www.reddit.com/r/${sub}/about.json`,{waitUntil:"domcontentloaded",timeout:20000});
      const a = JSON.parse(await page.evaluate(()=>document.body.innerText)).data||{};
      if (!a || a.subreddit_type===undefined) { o.exists=false; results.push(o); console.log(JSON.stringify(o)); await sleep(rand(600,1100)); continue; }
      o.type=a.subreddit_type; o.subs=a.subscribers; o.st=a.submission_type; o.restrict=a.restrict_posting;
      await sleep(rand(500,1000));
      await page.goto(`https://www.reddit.com/r/${sub}/about/rules.json`,{waitUntil:"domcontentloaded",timeout:20000});
      const rules=(JSON.parse(await page.evaluate(()=>document.body.innerText)).rules)||[];
      for (const r of rules) {
        const blob=`${r.short_name||""} :: ${r.description||""}`;
        if (PHONE_BAN.test(blob)) o.phoneBan.push((r.short_name||"").slice(0,40));
        if (KARMA_GATE.test(blob)) o.karmaHint.push((r.short_name||"").slice(0,40));
      }
    } catch(e){ o.err=e.message.slice(0,40); }
    results.push(o);
    console.log(JSON.stringify(o));
    await sleep(rand(700,1300));
  }
  await page.close();
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
