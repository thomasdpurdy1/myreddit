"""
Public Reddit JSON client — read-only, no API credentials required.

This uses Reddit's public .json endpoints (e.g. reddit.com/r/<sub>/new.json),
which are available without an app or OAuth. It is strictly READ-ONLY.

Compliance notes (Reddit Responsible Builder Policy & API rules):
  - We send a descriptive User-Agent identifying the tool and contact.
  - We rate-limit ourselves conservatively (well under Reddit's limits).
  - We do NOT log in, vote, post, comment, or send messages.
  - Heavy/commercial scraping requires Reddit's approved Data API — this tool
    is for light, personal, read-only monitoring only.
"""
import time
import json
import urllib.request
import urllib.parse
import urllib.error

# Identify ourselves honestly. Edit the contact to your Reddit username.
USER_AGENT = "hire-monitor/1.0 (read-only personal use; contact: u/your_username)"

# Conservative self-imposed rate limit. Reddit's unauthenticated guidance is
# roughly 10 requests/min; we stay well under that.
MIN_SECONDS_BETWEEN_REQUESTS = 2.0

_last_request_time = 0.0


class RedditPublicError(Exception):
    pass


def _throttle():
    global _last_request_time
    elapsed = time.time() - _last_request_time
    if elapsed < MIN_SECONDS_BETWEEN_REQUESTS:
        time.sleep(MIN_SECONDS_BETWEEN_REQUESTS - elapsed)
    _last_request_time = time.time()


def _get(path: str, params: dict | None = None) -> dict:
    """GET a public reddit JSON endpoint and return parsed JSON."""
    _throttle()
    url = f"https://www.reddit.com{path}"
    if params:
        url += "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if resp.status == 429:
                raise RedditPublicError("Rate limited by Reddit (429). Slow down.")
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code == 429:
            raise RedditPublicError(
                "Rate limited by Reddit (HTTP 429). Wait a bit and try again."
            ) from e
        if e.code == 403:
            raise RedditPublicError(
                "Access forbidden (HTTP 403). The subreddit may be private/quarantined."
            ) from e
        raise RedditPublicError(f"HTTP {e.code} fetching {url}") from e
    except urllib.error.URLError as e:
        raise RedditPublicError(f"Network error: {e.reason}") from e


def _parse_listing(data: dict) -> list[dict]:
    """Turn a Reddit listing JSON into a clean list of post dicts."""
    posts = []
    for child in data.get("data", {}).get("children", []):
        d = child.get("data", {})
        posts.append({
            "id": d.get("id"),
            "title": d.get("title", ""),
            "author": d.get("author", ""),
            "subreddit": d.get("subreddit", ""),
            "score": d.get("score", 0),
            "num_comments": d.get("num_comments", 0),
            "created_utc": d.get("created_utc", 0),
            "permalink": "https://www.reddit.com" + d.get("permalink", ""),
            "url": d.get("url", ""),
            "selftext": (d.get("selftext", "") or "")[:1000],
            "link_flair_text": d.get("link_flair_text"),
        })
    return posts


def fetch_new(subreddit: str, limit: int = 25) -> list[dict]:
    data = _get(f"/r/{subreddit}/new.json", {"limit": min(limit, 100)})
    return _parse_listing(data)


def fetch_top(subreddit: str, time_filter: str = "day", limit: int = 25) -> list[dict]:
    data = _get(
        f"/r/{subreddit}/top.json",
        {"t": time_filter, "limit": min(limit, 100)},
    )
    return _parse_listing(data)


def fetch_hot(subreddit: str, limit: int = 25) -> list[dict]:
    data = _get(f"/r/{subreddit}/hot.json", {"limit": min(limit, 100)})
    return _parse_listing(data)


def search(subreddit: str, query: str, limit: int = 25, sort: str = "new") -> list[dict]:
    data = _get(
        f"/r/{subreddit}/search.json",
        {"q": query, "restrict_sr": 1, "limit": min(limit, 100), "sort": sort},
    )
    return _parse_listing(data)
