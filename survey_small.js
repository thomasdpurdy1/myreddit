// GENTLE survey: ONE request per sub (about.json only), long delays, to avoid the
// rate-limit that bit us before. Reports existence/type/members/text-post support.
const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const rand=(a,b)=>a+Math.random()*(b-a);
const SUBS=[
 // unverified from last pass
 "norcal","NorthBay","peninsula","paloalto","Sunnyvale","DalyCity","SantaRosa",
 "Petaluma","Livermore","Concord","walnutcreek","Modesto","Richmond_CA",
 // smaller towns / suburbs
 "Pleasanton","SanRamon","Danville","Martinez","Pittsburg","Antioch","Brentwood_CA",
 "SanLeandro","Alameda","Pacifica","SouthSanFrancisco","Burlingame","Millbrae",
 "FosterCity","halfmoonbay","Cupertino","MountainView","LosGatos","Campbell",
 "Milpitas","SantaClara","Gilroy","Watsonville","Salinas","Monterey","Vacaville",
 "Fairfield","Novato","SanRafael","Sausalito","MillValley","ElCerrito","Emeryville",
 "CastroValley","UnionCity","Davis","Roseville","Folsom","ElkGrove","Chico","Tracy"
];
(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const page=await b.contexts()[0].newPage();
  for(const sub of SUBS){
    const o={sub};
    try{
      const resp=await page.goto(`https://www.reddit.com/r/${sub}/about.json`,{waitUntil:"domcontentloaded",timeout:20000});
      const txt=await page.evaluate(()=>document.body.innerText);
      let a=null; try{a=JSON.parse(txt).data;}catch{ o.err="non-json(rate-limit?)"; }
      if(a&&a.subreddit_type!==undefined){o.type=a.subreddit_type;o.subs=a.subscribers;o.st=a.submission_type;}
      else if(!o.err){o.type="MISSING";}
    }catch(e){o.err=e.message.slice(0,24);}
    console.log(JSON.stringify(o));
    await sleep(rand(2200,4200)); // slow & gentle
  }
  await page.close();
})().catch(e=>{console.error("ERR",e.message);process.exit(1)});
