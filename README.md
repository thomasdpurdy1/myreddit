# Reddit Hire Monitor

A **read-only** tool that watches subreddits for posts matching your keywords,
so you can find people to hire and reach out to them **manually**.

## Why it works this way

Reddit disabled self-serve API key creation in late 2025 under its
[Responsible Builder Policy](https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy).
Clicking "create app" on `reddit.com/prefs/apps` now silently fails — that's why
you couldn't get a `client_id`/`secret`.

This tool sidesteps that entirely by using Reddit's **public `.json` endpoints**,
which need no app, no login, and no credentials.

## What it does / does NOT do

✅ Reads public posts (new / top / search)
✅ Filters by your keywords
✅ Saves matches to JSON for your review
✅ Rate-limits itself and sends an honest User-Agent

❌ Does NOT log in
❌ Does NOT post, comment, vote, or send DMs
❌ Does NOT mass-message or spam anyone

> **Staying safe:** Automated voting, posting, mass-DMing, or vote manipulation
> can get your account **banned**. This tool deliberately avoids all of that.
> When you find a good post, message that person **yourself**, like a normal user.

## Requirements

Python 3.10+ only. **No pip install needed** — it uses the standard library.

## Setup

1. Open [reddit_public.py](reddit_public.py) and edit the `USER_AGENT` line to
   include your real Reddit username (honest identification is required by Reddit):
   ```python
   USER_AGENT = "hire-monitor/1.0 (read-only personal use; contact: u/YOUR_USERNAME)"
   ```

## Usage

```bash
# Newest posts in a subreddit
python3 main.py new forhire --limit 25

# Top posts this week
python3 main.py top forhire --time week

# One-time keyword scan (saves matches to a file)
python3 main.py search forhire "python" "developer" "automation" -o leads.json

# Continuously watch for new matches (checks every 2 min)
python3 main.py watch forhire "python" "web developer" --interval 120 -o leads.json
```

### Good subreddits for hiring
`r/forhire`, `r/jobbit`, `r/freelance`, `r/slavelabour` (low-budget),
`r/hireaprogrammer`, plus niche skill subs.

> On `r/forhire`, posts are tagged `[Hiring]` or `[For Hire]`. To find people
> offering services, search/watch and look for `[For Hire]` in the title.

## Notes & limits

- Keep `--interval` at 60s or higher. The tool enforces a 2s gap between
  requests regardless.
- Public endpoints can rate-limit (HTTP 429). If that happens, wait and retry.
- For heavy or commercial use, Reddit requires the approved (paid) Data API.
  This tool is for **light, personal, read-only** monitoring only.
