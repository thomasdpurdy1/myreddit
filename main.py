#!/usr/bin/env python3
"""
Reddit Hire Monitor — read-only, no credentials, Reddit-policy compliant.

Watches subreddits for posts matching your keywords so you can reach out to
people MANUALLY. It never logs in, votes, posts, comments, or sends messages.
"""
import argparse
import sys

import monitor
from reddit_public import RedditPublicError


def cmd_new(args):
    monitor.list_new(args.subreddit, limit=args.limit, output=args.output)


def cmd_top(args):
    monitor.list_top(args.subreddit, time_filter=args.time,
                     limit=args.limit, output=args.output)


def cmd_search(args):
    monitor.search_keywords(args.subreddit, args.keywords,
                            limit=args.limit, output=args.output)


def cmd_watch(args):
    monitor.watch(args.subreddit, args.keywords,
                  interval_seconds=args.interval, output=args.output)


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="hire-monitor",
        description="Read-only Reddit monitor for finding people to hire. "
                    "No login, no automation — fully within Reddit's rules.",
    )
    sub = p.add_subparsers(dest="command", required=True)

    n = sub.add_parser("new", help="List newest posts in a subreddit")
    n.add_argument("subreddit", help="Subreddit name (no r/ prefix)")
    n.add_argument("--limit", type=int, default=25, help="How many posts (max 100)")
    n.add_argument("--output", "-o", help="Save results to a JSON file")
    n.set_defaults(func=cmd_new)

    t = sub.add_parser("top", help="List top posts in a subreddit")
    t.add_argument("subreddit", help="Subreddit name")
    t.add_argument("--time", default="day",
                   choices=["hour", "day", "week", "month", "year", "all"],
                   help="Time window (default: day)")
    t.add_argument("--limit", type=int, default=25, help="How many posts (max 100)")
    t.add_argument("--output", "-o", help="Save results to a JSON file")
    t.set_defaults(func=cmd_top)

    s = sub.add_parser("search", help="Find posts matching keywords (one-time scan)")
    s.add_argument("subreddit", help="Subreddit name")
    s.add_argument("keywords", nargs="+", help="One or more keywords to match")
    s.add_argument("--limit", type=int, default=50, help="Posts to scan (max 100)")
    s.add_argument("--output", "-o", help="Save matches to a JSON file")
    s.set_defaults(func=cmd_search)

    w = sub.add_parser("watch", help="Continuously watch for new keyword matches")
    w.add_argument("subreddit", help="Subreddit name")
    w.add_argument("keywords", nargs="+", help="One or more keywords to match")
    w.add_argument("--interval", type=int, default=120,
                   help="Seconds between checks (min 60)")
    w.add_argument("--output", "-o", help="Append matches to a JSON file")
    w.set_defaults(func=cmd_watch)

    return p


if __name__ == "__main__":
    args = build_parser().parse_args()
    try:
        args.func(args)
    except RedditPublicError as e:
        print(f"[ERROR] {e}", file=sys.stderr)
        sys.exit(1)
    except KeyboardInterrupt:
        print("\nInterrupted.")
