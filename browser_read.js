#!/usr/bin/env node
/**
 * Read-only Reddit reader that ATTACHES to your already-running Chrome
 * (profile 1pauly-dh) over the DevTools debug port. It does NOT extract
 * cookies, does NOT touch your Keychain, and does NOT log in — your real
 * browser holds the session; this script only reads rendered pages.
 *
 * STRICTLY READ-ONLY: it navigates and scrapes. It never clicks vote/post/
 * comment/message buttons. Keep usage gentle (no tight polling loops).
 *
 * Prereq: launch Chrome with the debug port (see README / the printed help).
 *
 * Usage:
 *   node browser_read.js <subreddit> [sort] [limit] [keyword ...]
 *   node browser_read.js forhire new 25
 *   node browser_read.js forhire new 25 python developer automation
 */
const { chromium } = require("playwright-core");

const DEBUG_URL = "http://127.0.0.1:9222";

function parseArgs(argv) {
  const [subreddit, sort = "new", limitStr = "25", ...keywords] = argv;
  if (!subreddit) {
    console.error(
      "Usage: node browser_read.js <subreddit> [sort=new|hot|top] [limit] [keyword ...]"
    );
    process.exit(2);
  }
  const limit = Math.min(parseInt(limitStr, 10) || 25, 100);
  return { subreddit, sort, limit, keywords: keywords.map((k) => k.toLowerCase()) };
}

async function connect() {
  try {
    return await chromium.connectOverCDP(DEBUG_URL);
  } catch (e) {
    console.error(
      "\n[ERROR] Could not attach to Chrome on " + DEBUG_URL + ".\n" +
      "Start your profile's Chrome with the debug port first:\n\n" +
      '  /Applications/Google\\ Chrome.app/Contents/MacOS/Google\\ Chrome \\\n' +
      '    --remote-debugging-port=9222 \\\n' +
      '    --profile-directory="Profile 19"\n\n' +
      "(Profile 19 == your '1pauly-dh' profile. Quit Chrome fully first.)\n"
    );
    process.exit(1);
  }
}

async function main() {
  const { subreddit, sort, limit, keywords } = parseArgs(process.argv.slice(2));
  const browser = await connect();

  // Reuse the existing logged-in context (your profile), don't make a new one.
  const context = browser.contexts()[0];
  if (!context) {
    console.error("[ERROR] No browser context found in the attached Chrome.");
    process.exit(1);
  }
  const page = await context.newPage();

  const url = `https://www.reddit.com/r/${subreddit}/${sort}/`;
  console.error(`Reading ${url} (as your logged-in profile)…`);
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });

  // New Reddit renders posts as <shreddit-post> custom elements with data attrs.
  await page.waitForSelector("shreddit-post", { timeout: 20000 }).catch(() => {});

  // New Reddit lazy-loads posts on scroll. Scroll gently until we have enough
  // posts (or stop growing). Slow + bounded to stay gentle on Reddit.
  let prevCount = 0;
  for (let i = 0; i < 15; i++) {
    const count = await page.$$eval("shreddit-post", (e) => e.length);
    if (count >= limit || count === prevCount) {
      if (count === prevCount && i > 1) break; // no new posts loaded
    }
    if (count >= limit) break;
    prevCount = count;
    await page.evaluate(() => window.scrollBy(0, document.body.scrollHeight));
    await page.waitForTimeout(1200);
  }

  let posts = await page.$$eval("shreddit-post", (els) =>
    els.map((el) => ({
      id: el.getAttribute("id") || "",
      title: el.getAttribute("post-title") || (el.querySelector("[slot=title]")?.textContent || "").trim(),
      author: el.getAttribute("author") || "",
      subreddit: el.getAttribute("subreddit-prefixed-name") || "",
      score: parseInt(el.getAttribute("score") || "0", 10),
      num_comments: parseInt(el.getAttribute("comment-count") || "0", 10),
      created: el.getAttribute("created-timestamp") || "",
      permalink: "https://www.reddit.com" + (el.getAttribute("permalink") || ""),
      flair: (el.getAttribute("flair-text") || "").trim(),
    }))
  );

  posts = posts.slice(0, limit);

  if (keywords.length) {
    posts = posts.filter((p) =>
      keywords.some((k) => (p.title + " " + p.flair).toLowerCase().includes(k))
    );
  }

  console.error(
    `\n=== ${posts.length} post(s) in r/${subreddit} (${sort})` +
    (keywords.length ? ` matching ${JSON.stringify(keywords)}` : "") + " ===\n"
  );
  for (const p of posts) {
    const flair = p.flair ? ` [${p.flair}]` : "";
    console.log(`[${String(p.score).padStart(4)}↑ ${String(p.num_comments).padStart(3)}💬]${flair} ${p.title.slice(0, 90)}`);
    console.log(`      by u/${p.author} · ${p.created}`);
    console.log(`      ${p.permalink}\n`);
  }

  // Print machine-readable JSON to a fd-3-style trailer for optional saving.
  if (process.env.OUTPUT_JSON) {
    require("fs").writeFileSync(process.env.OUTPUT_JSON, JSON.stringify(posts, null, 2));
    console.error(`Saved ${posts.length} post(s) to ${process.env.OUTPUT_JSON}`);
  }

  await page.close();           // close only the tab we opened
  await browser.close();        // detach CDP; does NOT quit your Chrome
}

main().catch((e) => {
  console.error("[ERROR]", e.message);
  process.exit(1);
});
