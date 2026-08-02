// Robust, human-in-the-loop comment FILLER. Opens a thread, expands the "Add a
// comment" composer, types the draft, then STOPS (never submits). Logs each step.
const fs = require("fs");
const { chromium } = require("playwright-core");
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const rand=(a,b)=>a+Math.random()*(b-a);
const [,, url, file] = process.argv;
const body = fs.readFileSync(file, "utf8").trim();

(async()=>{
  const b=await chromium.connectOverCDP("http://127.0.0.1:9222");
  const ctx=b.contexts()[0];
  const page=await ctx.newPage();
  console.error("opening thread…");
  await page.goto(url,{waitUntil:"domcontentloaded",timeout:40000});
  await sleep(rand(2500,3500));               // let shreddit hydrate
  // scroll down a touch so the top-level comment box is in view
  await page.mouse.wheel(0, 600); await sleep(800);
  await page.mouse.wheel(0, 400); await sleep(800);

  // 1) Try to find an already-present editable box first.
  const editableSel = 'shreddit-composer [contenteditable="true"], div[contenteditable="true"][role="textbox"], textarea[name="comment"]';
  let editable = page.locator(editableSel).filter({ visible:true }).first();

  if (!(await editable.count())) {
    console.error("composer not open; clicking the 'Add a comment' trigger…");
    const triggers = [
      page.getByRole('button', { name:/add a comment|join the conversation|comment/i }),
      page.locator('comment-composer-host, shreddit-async-loader[bundlename*="comment"]'),
      page.locator('[aria-label*="Add a comment" i]'),
      page.getByText(/add a comment|join the conversation|what are your thoughts/i),
      page.locator('faceplate-textarea-input'),
    ];
    for (const t of triggers) {
      try {
        if (await t.count()) {
          await t.first().scrollIntoViewIfNeeded().catch(()=>{});
          await sleep(rand(400,800));
          await t.first().click({ timeout: 4000 }).catch(()=>{});
          await sleep(rand(900,1500));
          editable = page.locator(editableSel).filter({ visible:true }).first();
          if (await editable.count()) { console.error("composer opened ✓"); break; }
        }
      } catch(e){ /* try next */ }
    }
  } else {
    console.error("composer already visible ✓");
  }

  await editable.waitFor({ state:"visible", timeout: 12000 });
  console.error("typing comment…");
  await editable.click();
  await sleep(rand(300,600));
  // insertText drops it in one shot in the rich editor; fall back to fill for textarea
  const tag = await editable.evaluate(el=>el.tagName.toLowerCase()).catch(()=> "");
  if (tag==="textarea" || tag==="input") { await editable.fill(body); }
  else { await page.keyboard.insertText(body); }
  await sleep(rand(500,900));
  console.error("\n✅ Comment is typed into the box. NOT submitted.");
  console.error("   → Switch to Chrome, tweak the wording to your voice, click Comment.\n");
  await b.close().catch(()=>{});  // detach only; tab stays
})().catch(e=>{ console.error("[ERROR]", e.message); process.exit(1); });
