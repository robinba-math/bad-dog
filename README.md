# Bad Dog

A playful, timed anagram game where you race the clock to find every 3+ letter everyday English word you can build from 4–5 reusable letters.

## How to Play

- **Reuse letters freely:** Every tile on the 4- or 5-letter rack can be used multiple times in a single word (e.g. `RETREAT`, `TATTER`, `CREEK`).
- **Word Yard:** All valid words appear below in ascending length order, sorted A–Z within each length group.
- **Top Dog Pangrams:** Use every letter on the rack at least once for a **+350** bonus.
- **Keyboard & Click Controls:**
  - `A–Z` or click tiles to type
  - `Backspace` to delete · `Esc` to clear
  - `Space` to shuffle the rack (without clearing your current word)
  - `Enter` to submit a word
- **Round End:** Missed words reveal in coral, every word links to its Wiktionary definition, and you earn a **Bad Dog → Top Dog** rank. Local high scores save automatically in `localStorage`.

## Development

```bash
npm install
npm run dev      # starts local dev server at http://127.0.0.1:8081/
npm test         # runs Vitest unit tests
npm run build    # typechecks and builds production bundle into dist/
```

### Dictionary

The word list in `src/data/dictionary.ts` and curated rack pool in `src/data/rootPool.ts` are generated from **SCOWL ≤ 50 ∩ NWL2018** (`13,990` everyday 3+ letter words using ≤ 5 distinct letters). To regenerate them after tweaking `scripts/build-dictionary.mjs`:

```bash
npm run generate:dict
```

## Deploying to GitHub Pages

This repo includes [`.github/workflows/pages.yml`](.github/workflows/pages.yml), which runs tests, builds `dist/`, and publishes to GitHub Pages automatically on every push to `main`.

After pushing to GitHub, enable Pages once in **Settings → Pages → Build and deployment → Source: GitHub Actions**.
