#!/usr/bin/env python3
"""Validate data.json for the Kids News website.

Checks: editions from 2026-12-18 have >= 10 stories (legacy editions
before that, >= 6, matching the Space archive); every story (daily + monthly)
has zh and en headline/body; sections are hk/world; dates look sane.
Exit code 0 = OK, 1 = problems found.
"""
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
MONTH_RE = re.compile(r"^\d{4}-\d{2}$")


def check_story(story, where, problems):
    if story.get("section") not in ("hk", "world"):
        problems.append(f"{where}: section must be 'hk' or 'world', got {story.get('section')!r}")
    for field in ("headline", "body"):
        value = story.get(field) or {}
        for lang in ("zh", "en"):
            if not str(value.get(lang, "")).strip():
                problems.append(f"{where}: {field}.{lang} is missing or empty")
    if not story.get("imageUrl"):
        topic = story.get("topicText") or {}
        for lang in ("zh", "en"):
            if not str(topic.get(lang, "")).strip():
                problems.append(f"{where}: no imageUrl and topicText.{lang} is missing")


def main(path=None):
    path = pathlib.Path(path) if path else HERE / "data.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:  # noqa: BLE001
        print(f"FAIL: cannot read {path}: {exc}")
        return 1

    problems = []
    editions = data.get("editions")
    if not isinstance(editions, list) or not editions:
        problems.append("editions must be a non-empty list")
        editions = []

    seen_dates = set()
    for edition in editions:
        date = edition.get("date", "")
        if not DATE_RE.match(str(date)):
            problems.append(f"edition date {date!r} is not YYYY-MM-DD")
        if date in seen_dates:
            problems.append(f"duplicate edition date {date}")
        seen_dates.add(date)
        stories = edition.get("stories") or []
        minimum = 10 if str(date) >= "2026-12-18" else 6
        if len(stories) < minimum:
            problems.append(f"{date}: only {len(stories)} stories, need at least {minimum}")
        for i, story in enumerate(stories, 1):
            check_story(story, f"{date} story {i}", problems)

    monthly = data.get("monthly") or {}
    if monthly:
        if not MONTH_RE.match(str(monthly.get("month", ""))):
            problems.append(f"monthly.month {monthly.get('month')!r} is not YYYY-MM")
        for i, story in enumerate(monthly.get("items") or [], 1):
            check_story(story, f"monthly item {i}", problems)
            if not DATE_RE.match(str(story.get("date", ""))):
                problems.append(f"monthly item {i}: date is not YYYY-MM-DD")

    if problems:
        print(f"FAIL: {len(problems)} problem(s) in {path.name}:")
        for p in problems:
            print(f"  - {p}")
        return 1
    total = sum(len(e.get("stories") or []) for e in editions)
    print(f"OK: {len(editions)} edition(s), {total} daily stories, "
          f"{len(monthly.get('items') or [])} monthly items. All bilingual checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else None))
