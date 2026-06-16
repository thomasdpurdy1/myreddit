#!/usr/bin/env node
/**
 * Human-in-the-loop Reddit poster. Like browser_read.js, it ATTACHES to your
 * already-running, logged-in Chrome over the DevTools debug port (9222). It
 * does NOT extract cookies, does NOT log in, and does NOT mass-post. It drives
 * ONE post or ONE reply that you wrote, typing it in with human-like pacing in
 * your real browser, then STOPS so you can read it and click the final button.
 *
 *   - It fills the form/comment box and then waits.
 *   - It clicks the final Post/Comment button ONLY if you pass --confirm.
 *
 * This is a tool to save you typing on a single deliberate action — it is NOT
 * a bot for spamming. Automated mass-posting/voting/DMing violates Reddit's
 * User Agreement and can get your account banned. Use it gently and honestly.
 *
 * Usage:
 *   # Submit a NEW text post to a subreddit:
 *   node browser_post.js submit <subreddit> --title "..." [--body "..."] [--body-file path] [--confirm]
 *
 *   # REPLY to an existing post/comment thread:
 *   node browser_post.js reply <postUrl>   --body "..."  [--body-file path] [--confirm]
 *
 * Examples:
 *   node browser_post.js submit forhire --title "[For Hire] Full-stack dev" --body-file pitch.md
 *   node browser_post.js reply "https://www.reddit.com/r/forhire/comments/abc123/..." --body "Sent you a DM!"
 */
const fs = require("fs");
const { chromium } = require("playwright-core");

const DEBUG_URL = "http://127.0.0.1:9222";

// ---------- arg parsing ----------
function parseArgs(argv) {
  const [mode, target, ...rest] = argv;
  const opts = { title: "", body: "", flair: "", confirm: false };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--title") opts.title = rest[++i] || "";
    else if (a === "--body") opts.body = rest[++i] || "";
    else if (a === "--body-file") opts.body = fs.readFileSync(rest[++i], "utf8");
    else if (a === "--flair") opts.flair = rest[++i] || "";
    else if (a === "--confirm") opts.confirm = true;
    else console.error(`[warn] ignoring unknown arg: ${a}`);
  }

  if (mode === "submit") {
    if (!target || !opts.title) usage("submit needs <subreddit> and --title");
  } else if (mode === "reply") {
    if (!target || !opts.body) usage("reply needs <postUrl> and --body/--body-file");
  } else {
    usage("first arg must be 'submit' or 'reply'");
  }
  return { mode, target, ...opts };
}

function usage(msg) {
  console.error(
    `\n[ERROR] ${msg}\n\n` +
    "  node browser_post.js submit <subreddit> --title \"...\" [--body \"...\"] [--body-file path] [--confirm]\n" +
    "  node browser_post.js reply  <postUrl>    --body \"...\" [--body-file path] [--confirm]\n"
  );
  process.exit(2);
}

// ---------- human-like helpers ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (min, max) => min + Math.random() * (max - min);

// Idle human movement: a couple of small mouse moves and a gentle scroll, the
// kind of thing a person does while reading a page before they start typing.
async function humanIdle(page) {
  try {
    for (let i = 0; i < rand(2, 4); i++) {
      await page.mouse.move(rand(120, 900), rand(140, 600), { steps: Math.round(rand(5, 15)) });
      await sleep(rand(150, 500));
    }
    await page.mouse.wheel(0, rand(120, 380));
    await sleep(rand(400, 900));
    await page.mouse.wheel(0, -rand(60, 200));
    await sleep(rand(300, 700));
  } catch {}
}

// Drop the whole text in at once (like a paste) instead of typing char by char.
// Uses insertText so it lands in one shot. Falls back to fill() for plain
// <textarea> fields.
async function pasteText(page, locator, text) {
  await locator.click();
  await sleep(rand(200, 450));
  const tag = await locator.evaluate((el) => el.tagName.toLowerCase()).catch(() => "");
  if (tag === "textarea" || tag === "input") {
    await locator.fill(text);
  } else {
    // contenteditable rich editor: insert the text as a single edit.
    await page.keyboard.insertText(text);
  }
  await sleep(rand(300, 600));
}

// Type text char-by-char with small, slightly random delays so it doesn't
// arrive as one instantaneous paste. Pauses a little longer at spaces/newlines.
async function humanType(locator, text) {
  await locator.click();
  await sleep(rand(250, 600));
  for (const ch of text) {
    await locator.type(ch, { delay: 0 });
    let d = rand(35, 110);
    if (ch === " ") d += rand(10, 60);
    if (ch === "\n") d += rand(150, 400);
    await sleep(d);
  }
  await sleep(rand(300, 700));
}

// ---------- connect (same approach as browser_read.js) ----------
async function connect() {
  try {
    return await chromium.connectOverCDP(DEBUG_URL);
  } catch (e) {
    console.error(
      "\n[ERROR] Could not attach to Chrome on " + DEBUG_URL + ".\n" +
      "Start your logged-in Chrome with the debug port first (quit Chrome fully first):\n\n" +
      '  /Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome \\\n' +
      '    --remote-debugging-port=9222 \\\n' +
      '    --profile-directory="Profile 19"\n'
    );
    process.exit(1);
  }
}

// ---------- flair picker ----------
// Opens the "Add flair" tray and clicks the flair whose label matches (e.g.
// "Hiring" / "For Hire" on r/forhire). Best-effort: if the sub has no flairs or
// the layout differs, it logs and moves on rather than failing the whole post.
async function pickFlair(page, flair) {
  console.error(`Selecting flair "${flair}"…`);
  const trigger = page
    .locator('button:has-text("Add flair"), button:has-text("flair"), [aria-label*="flair" i]')
    .first();
  if (!(await trigger.count())) {
    console.error('[warn] no flair button found; skipping flair.');
    return;
  }
  await trigger.click().catch(() => {});
  await sleep(rand(500, 1000));

  const option = page
    .locator(`[role="button"]:has-text("${flair}"), button:has-text("${flair}"), span:has-text("${flair}")`)
    .first();
  if (await option.count()) {
    await option.click().catch(() => {});
    await sleep(rand(300, 700));
    // Confirm/apply the flair tray if there's an Apply/Done button.
    const apply = page.locator('button:has-text("Apply"), button:has-text("Done"), button:has-text("Save")').first();
    if (await apply.count()) { await apply.click().catch(() => {}); await sleep(rand(300, 600)); }
  } else {
    console.error(`[warn] flair "${flair}" not found in the list; leaving it unset.`);
  }
}

// ---------- submit a new post ----------
async function doSubmit(page, sub, title, body, flair, confirm) {
  const url = `https://www.reddit.com/r/${sub}/submit/?type=TEXT`;
  console.error(`Opening submit page for r/${sub}…`);
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  await sleep(rand(1200, 2200)); // let the editor hydrate
  await humanIdle(page);          // glance around the page like a person would

  // New Reddit's composer is a faceplate-textarea (title) + rich text body.
  const titleBox = page
    .locator('textarea[name="title"], faceplate-textarea-input[name="title"] textarea, [data-testid="submit-post-title"] textarea')
    .first();
  await titleBox.waitFor({ state: "visible", timeout: 15000 });
  console.error("Typing title…");
  await humanType(titleBox, title);

  if (body) {
    await sleep(rand(400, 900));
    // New Reddit renders several contenteditable nodes; only the one inside the
    // composer is the real, visible body box. Filter to visible to avoid the
    // hidden duplicates.
    const bodyBox = page
      .locator('shreddit-composer [contenteditable="true"], div[role="textbox"][contenteditable="true"], textarea[name="body"]')
      .filter({ visible: true })
      .first();
    await bodyBox.waitFor({ state: "visible", timeout: 15000 });
    console.error("Pasting body…");
    await pasteText(page, bodyBox, body);
  }

  if (flair) await pickFlair(page, flair);

  const postBtn = page
    .locator('button[type="submit"]:has-text("Post"), button:has-text("Post")')
    .last();
  await finish(page, postBtn, confirm, "post");
}

// ---------- reply to a thread ----------
async function doReply(page, postUrl, body, confirm) {
  console.error(`Opening thread to reply…`);
  await page.goto(postUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
  await sleep(rand(1200, 2200));
  await humanIdle(page); // skim the thread before replying, like a person would

  // The top-level "Add a comment" control opens the composer.
  const opener = page
    .locator('[data-testid="comment-submission-form-richtext"], button:has-text("Add a comment"), [aria-label="Add a comment"]')
    .first();
  if (await opener.count()) {
    await opener.click().catch(() => {});
    await sleep(rand(500, 1100));
  }

  const commentBox = page
    .locator('shreddit-composer [contenteditable="true"], div[role="textbox"][contenteditable="true"], textarea[name="comment"]')
    .filter({ visible: true })
    .first();
  await commentBox.waitFor({ state: "visible", timeout: 15000 });
  console.error("Typing comment…");
  await humanType(commentBox, body);

  const commentBtn = page
    .locator('button:has-text("Comment"), button[type="submit"]:has-text("Comment")')
    .last();
  await finish(page, commentBtn, confirm, "comment");
}

// ---------- final step: stop, or submit only with --confirm ----------
async function finish(page, button, confirm, kind) {
  if (!confirm) {
    console.error(
      `\n✅ Form is filled in. STOPPING before submit (no --confirm given).\n` +
      `   → Read it over in your Chrome window, then click the ${kind} button yourself.\n` +
      `   (Re-run with --confirm if you want this script to click it for you.)\n`
    );
    console.error(
      "The filled-in tab stays open in your Chrome — this script now exits.\n" +
      "Switch to that Chrome tab, read it, and click the button yourself."
    );
    await sleep(rand(800, 1500)); // brief settle so the last keystroke registers
    return;
  }

  console.error(`\n--confirm given: clicking the ${kind} button in 3s… (Ctrl+C to abort)`);
  await sleep(3000);
  await button.waitFor({ state: "visible", timeout: 10000 });
  await button.scrollIntoViewIfNeeded().catch(() => {});
  await sleep(rand(300, 700));
  await button.click();
  await sleep(rand(1500, 2500));

  // Reddit may pop a "your post may break these rules" check modal. If it does,
  // surface the rule text and click the modal's confirm button to proceed.
  const modal = page.locator('text=/may break these .*rules|post may break/i').first();
  if (await modal.count()) {
    const txt = await page.evaluate(() => {
      const m = document.querySelector('[role="dialog"], dialog');
      return m ? m.innerText.replace(/\s+/g, " ").slice(0, 400) : "";
    }).catch(() => "");
    console.error(`\n[rule check modal] ${txt}\n`);
    const proceed = page
      .locator('button:has-text("Post anyway"), button:has-text("Continue"), button:has-text("Post"), button:has-text("Confirm")')
      .last();
    if (await proceed.count()) {
      await proceed.click().catch(() => {});
      console.error("Confirmed the rule-check modal; submitting.");
      await sleep(rand(2000, 3500));
    }
  }
  console.error(`Clicked ${kind}. Check your browser — Reddit/AutoMod may still remove it.`);
  await sleep(rand(2000, 3500));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const browser = await connect();
  const context = browser.contexts()[0];
  if (!context) {
    console.error("[ERROR] No browser context found in the attached Chrome.");
    process.exit(1);
  }
  const page = await context.newPage();

  try {
    if (args.mode === "submit") {
      await doSubmit(page, args.target, args.title, args.body, args.flair, args.confirm);
    } else {
      await doReply(page, args.target, args.body, args.confirm);
    }
  } finally {
    // Detach CDP; does NOT quit your Chrome. (Tab stays if we held it open.)
    await browser.close().catch(() => {});
  }
}

main().catch((e) => {
  console.error("[ERROR]", e.message);
  process.exit(1);
});
