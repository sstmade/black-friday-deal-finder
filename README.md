# black-friday-deal-finder

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/sstmade/black-friday-deal-finder/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/sstmade/black-friday-deal-finder/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

Saturday Verdict — a real Black Friday deal finder. 44 Black Friday and Cyber Monday deals, each price checked on Saturday, Nov 28, 2026, in a deals source that names the store, each with a sale price, usual price, discount, store link, check time and an honest verdict (new low, strong deal, routine sale or modest cut) with the evidence behind it. Searchable and filterable by category, store and discount, with sorting, a new-lows-only view, cross-store price comparisons on the best deals, and a page explaining how every price was checked.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests: the site is static files under `app/` (Node 22 standard library only).

To hand the site in the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's vendored `vendor/makefun-frontend.ts`.

## Layout

- `main.ts` — entrypoint: copies the site and screenshots, writes `dossier.json`
- `serve.ts` — serves `app/` locally for testing and screenshots
- `shoot.mjs` — takes the 4 screenshots in `shots.json` with stock Chromium over CDP
- `verify.mjs` — opens the site in Chromium and checks the finder works with no external requests
- `app/index.html` — the page shell
- `app/data.js` — the 44 checked deals (price, usual price, store, link, check time, source, verdict)
- `app/filters.js` — filtering and sorting (pure functions)
- `app/views.js` — HTML for the list, deal pages and the how-checked page
- `app/main.js` — routing, search and filter wiring
- `app/style.css` — the site's own design (system fonts, no external assets)
- `screenshots/` — 4 real renders of the site in Chromium (desktop list, deal page, filtered view, phone)
- `TRANSCRIPT.md` — build log of the agent session that built this entry

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
