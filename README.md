# 小朋友新聞台 Kids News — public website

A static children's news website (plain HTML/CSS/JS, no build step) for
deployment to GitHub Pages. General audience: no child or parent names.
Default language is Traditional Chinese; visitors can switch the whole
page (UI + every story) to English anytime. The choice is remembered in
`localStorage` (`kidsNewsLang`).

## Files

- `index.html` — page shell
- `styles.css` — bright, mobile-first styling, large tap targets
- `app.js` — rendering, language toggle, date archive, monthly top 10,
  per-story read-aloud
- `data.json` — all news content (the only file that changes daily)
- `build_check.py` — validates `data.json` before publishing

## Read-aloud rules

- Chinese stories: only a `zh-HK` / `yue` (Cantonese) device voice is
  used. If the device has none, a message is shown and nothing is read —
  never a Mandarin fallback.
- English stories: an English voice (en-GB preferred, then en-US).
- Tapping the same button again stops; starting another story stops the
  previous one.

## Data model (`data.json`)

```json
{
  "editions": [
    {
      "date": "2026-12-19",
      "stories": [
        {
          "section": "hk",
          "headline": { "zh": "…", "en": "…" },
          "body": { "zh": "…", "en": "…" },
          "imageUrl": "https://… or null",
          "imageCaption": { "zh": "…", "en": "…" },
          "topicText": { "zh": "…", "en": "…" },
          "sourceName": "…",
          "sourceUrl": "https://… or null"
        }
      ]
    }
  ],
  "monthly": {
    "month": "2026-12",
    "items": [ "same story shape, plus \"date\": \"YYYY-MM-DD\"" ]
  }
}
```

Rules:

- At least **10 stories per day** (more allowed). Hong Kong / world
  counts are flexible: cross-fill from the other section if one is short.
- First story in the list is the enlarged headline story. Ordinary
  weather must not be first (only typhoon signal No. 8+ or black
  rainstorm may lead).
- Every story needs both `zh` and `en` headline and body.
- `imageUrl` must be a real news photo. If a story has no photo, set
  `imageUrl: null` and give `topicText` in both languages — the site
  shows a topic-text placeholder. Never use fake/generated images.
- Keep past editions in `editions[]` so the date archive works
  (newest first or any order; the site sorts by date).

## Daily update workflow

1. Research/write the day's edition (same selection rules as the Space:
   child-suitable, accurate, real photos or topic text, sources).
2. Add the new edition to `data.json` (and refresh `monthly` when the
   ranking changes). Translate every story into both languages.
3. Validate: `python3 build_check.py` — must print `OK`.
4. Commit and push to the GitHub repo:
   `git add data.json && git commit -m "News YYYY-MM-DD" && git push`
5. GitHub Pages serves the updated site automatically (usually within a
   minute or two). No build step, no server code.

The existing Space is updated separately each day with the same news;
this website is the public, shareable copy.

## Seed data note

The bundled `data.json` is seeded with the 2026-12-19 headlines.
Bodies are simple sample text written for layout purposes, photos are
topic-text placeholders, and sources are blank. Real daily data (with
verified facts, real photos and source links) replaces the seed on the
first live update.

## Local preview

```sh
cd kids-news-website
python3 -m http.server 8000
# open http://localhost:8000
```
