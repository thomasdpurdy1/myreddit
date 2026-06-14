"""
Read-only subreddit monitoring built on Reddit's public JSON endpoints.

Use this to WATCH subreddits (e.g. r/forhire, r/jobbit) for posts that match
your keywords, then reach out to people MANUALLY. No login, no automation of
votes/posts/replies/DMs — fully within Reddit's rules.
"""
import json
import time
from datetime import datetime, timezone

import reddit_public as rp


def _fmt_time(utc: float) -> str:
    if not utc:
        return "?"
    return datetime.fromtimestamp(utc, tz=timezone.utc).strftime("%Y-%m-%d %H:%M UTC")


def _print_post(p: dict):
    flair = f" [{p['link_flair_text']}]" if p.get("link_flair_text") else ""
    print(f"  [{p['score']:>4}↑ {p['num_comments']:>3}💬]{flair} {p['title'][:90]}")
    print(f"        by u/{p['author']} · {_fmt_time(p['created_utc'])}")
    print(f"        {p['permalink']}")


def list_new(subreddit: str, limit: int = 25, output: str | None = None) -> list[dict]:
    posts = rp.fetch_new(subreddit, limit=limit)
    print(f"\n=== Newest {len(posts)} posts in r/{subreddit} ===")
    for p in posts:
        _print_post(p)
    if output:
        _export(posts, output)
    return posts


def list_top(subreddit: str, time_filter: str = "day", limit: int = 25,
             output: str | None = None) -> list[dict]:
    posts = rp.fetch_top(subreddit, time_filter=time_filter, limit=limit)
    print(f"\n=== Top {len(posts)} posts in r/{subreddit} ({time_filter}) ===")
    for p in posts:
        _print_post(p)
    if output:
        _export(posts, output)
    return posts


def search_keywords(subreddit: str, keywords: list[str], limit: int = 50,
                    output: str | None = None) -> list[dict]:
    """
    Search a subreddit for posts matching ANY of the given keywords.
    Done client-side after fetching 'new' so we control matching precisely.
    """
    posts = rp.fetch_new(subreddit, limit=limit)
    kw_lower = [k.lower() for k in keywords]
    matches = []
    for p in posts:
        haystack = (p["title"] + " " + p["selftext"]).lower()
        if any(k in haystack for k in kw_lower):
            matches.append(p)
    print(f"\n=== {len(matches)} match(es) for {keywords} in r/{subreddit} (of {len(posts)} scanned) ===")
    for p in matches:
        _print_post(p)
    if output:
        _export(matches, output)
    return matches


def watch(subreddit: str, keywords: list[str], interval_seconds: int = 120,
          output: str | None = None):
    """
    Poll a subreddit's new posts on an interval and print/save NEW matches.
    Interval is clamped to >=60s to respect Reddit. Press Ctrl+C to stop.
    """
    interval = max(60, interval_seconds)
    kw_lower = [k.lower() for k in keywords]
    seen: set[str] = set()
    print(f"Watching r/{subreddit} for {keywords} every {interval}s. Ctrl+C to stop.")
    try:
        while True:
            posts = rp.fetch_new(subreddit, limit=50)
            new_matches = []
            for p in posts:
                if p["id"] in seen:
                    continue
                seen.add(p["id"])
                haystack = (p["title"] + " " + p["selftext"]).lower()
                if any(k in haystack for k in kw_lower):
                    new_matches.append(p)
            if new_matches:
                print(f"\n[{datetime.now().strftime('%H:%M:%S')}] {len(new_matches)} new match(es):")
                for p in new_matches:
                    _print_post(p)
                    if output:
                        _append(p, output)
            time.sleep(interval)
    except KeyboardInterrupt:
        print("\nStopped watching.")


def _export(posts: list[dict], path: str):
    with open(path, "w") as f:
        json.dump(posts, f, indent=2)
    print(f"\nSaved {len(posts)} post(s) to {path}")


def _append(post: dict, path: str):
    try:
        with open(path) as f:
            data = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        data = []
    data.append(post)
    with open(path, "w") as f:
        json.dump(data, f, indent=2)
