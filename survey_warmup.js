// GENTLE survey of LOW-BARRIER, newbie-friendly subs good for warm-up COMMENTING.
// One about.json request per sub, long delays. Reports type/members/text-post + a
// rules.json pass ONLY for the genuinely-relevant ones to flag karma/age gates.
const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const rand=(a,b)=>a+Math.random()*(b-a);
const SUBS=[
 // newbie / low-barrier discussion (great for genuine warm-up comments)
 "NewToReddit","CasualConversation","NoStupidQuestions","self","RandomThoughts",
 "AskOldPeople","selfimprovement","AskMen","AskReddit","Showerthoughts",
 "tipofmytongue","whatisthisthing","OutOfTheLoop","explainlikeimfive","MadeMeSmile",
 // the user's real interests (boat/fishing/home/yard) -> authentic comments
 "boating","fishing","sailing","BoatLife","liveaboard","Fishing","DIY",
 "HomeImprovement","gardening","Cooking","fixit","HomeMaintenance","whittling",
 // karma-farm subs (included ONLY to label them as AVOID)
 "FreeKarma4U","NewToReddit2"
];
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const page=await b.contexts()[0].newPage();
  for(const sub of SUBS){
    const o={sub};
    try{
      await page.goto(`https://www.reddit.com/r/${sub}/about.json`,{waitUntil:"domcontentloaded",timeout:20000});
      const txt=await page.evaluate(()=>document.body.innerText);
      let a=null; try{a=JSON.parse(txt).data;}catch{o.err="ratelimit?";}
      if(a&&a.subreddit_type!==undefined){o.type=a.subreddit_type;o.subs=a.subscribers;o.st=a.submission_type;}
      else if(!o.err){o.type="MISSING";}
    }catch(e){o.err=e.message.slice(0,20);}
    console.log(JSON.stringify(o));
    await sleep(rand(2300,4300)); // gentle
  }
  await page.close();
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
