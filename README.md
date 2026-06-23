# Codex — ISO 3166-1 country codes

A small, fast, good-looking tool: type a **two-letter (alpha-2)** or
**three-letter (alpha-3)** country code and instantly see which country or
territory it belongs to — flag, official name, capital, region, calling code,
currency, languages and more. All **250** ISO 3166-1 entries are included.

No build step, no framework, no tracking. Just open `index.html`.

## Features

- **Alpha-2 / Alpha-3 toggle** — pick the code length; the field adapts.
- **Smart lookup** — exact code match, or type the wrong length / a numeric
  code / even a country *name* and it still finds it.
- **Live suggestions** — partial input opens a keyboard-navigable list
  (↑/↓ to move, ↵ to choose, Esc to dismiss).
- **Real SVG flags** (served from [flagcdn](https://flagcdn.com)), not emoji —
  with a tidy monogram fallback if a flag can't load.
- **Click any code to copy** it to the clipboard.
- **Light & dark themes** (follows your system; toggle to override).
- Fully responsive, accessible, and respects `prefers-reduced-motion`.

## Files

| File         | Purpose                                                        |
|--------------|---------------------------------------------------------------|
| `index.html` | Markup and document head.                                     |
| `styles.css` | The whole design system (editorial-atlas look).              |
| `app.js`     | Lookup engine, suggestions, copy, theming. Dependency-free.  |
| `data.js`    | All 250 countries (`window.COUNTRIES`).                       |

## Running it

It's a static site — any of these work:

```bash
# just open the file
open index.html          # macOS  (use xdg-open on Linux)

# …or serve it locally
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Data

Country data is built from the open
[`world-countries`](https://github.com/mledoze/countries) dataset
(ODbL 1.0) and follows the ISO 3166-1 standard (alpha-2, alpha-3 and
numeric codes). Flags are SVGs from flagcdn.

A couple of dial codes with malformed source data (Vatican City → `+379`,
Western Sahara → `+212`) are corrected during the build.
