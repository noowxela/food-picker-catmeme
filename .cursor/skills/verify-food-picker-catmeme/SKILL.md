---
name: verify-food-picker-catmeme
description: "Build the food-picker-catmeme static site, serve it with a local mock API, and drive the lunch picker, choosing lunch, and the restaurant list in a browser. Use after changing the food-picker frontend or before opening a PR."
---

# Verify food-picker-catmeme

Food Picker Catmeme is a lunch picker. The frontend is static HTML + jQuery + Bootstrap (`frontend/pages/*.html`), built for GitHub Pages by `frontend/scripts/build-static-site.sh`, which writes `assets/js/config.js` with `window.API_BASE`. It calls the Express/MongoDB backend under `/v1/restaurants` (`randomRestaurants`, `restaurantHistory`, `chooseVisit/:id`, list/search) and The Cat API for card images. Pages: Home `/` (random picker, filters, cards, 「Other People Eat」 history table `#history-list`), Restaurants `restaurants.html` (list, search, Add Restaurant), Lunch Pick History `history.html` (a static template page; the real history table is on Home).

The box has no MongoDB, and the live Render API answered with a Cloudflare challenge (HTTP 429), so this skill runs a **mock API** (`scripts/mock-api.mjs`, in-memory, 6 seed restaurants) and stubs The Cat API and Google Maps in the browser. Real backend behaviour (Mongo queries, auth on create/update/delete) is not covered here; backend tests live in `backend/` and need MongoDB.

Run from the repo root:

```bash
node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs launch
node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs doctor
node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs drive picker
node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs drive choose
node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs drive restaurants
node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs drive history
node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs cleanup
```

Playwright: set `PLAYWRIGHT=/abs/path/to/playwright/index.mjs` or run `npm i --no-save playwright` in `frontend/`.

## Launch

`launch` builds the static site into `/tmp/verify-food-picker-catmeme-run/site` with `API_BASE=http://127.0.0.1:4341/v1/`, starts the mock API on `127.0.0.1:4341` (`VERIFY_API_PORT`) and `scripts/static-server.mjs` on `127.0.0.1:4340` (`VERIFY_PORT`). Ready means `/` and the mock `/v1/restaurants` answer 200. Pids go to `/tmp/verify-food-picker-catmeme-run/run.json`; every mock API request is appended to `/tmp/verify-food-picker-catmeme-run/requests.jsonl`, which drives use to check side effects. It refuses ports taken by other processes.

## Doctor

`doctor` checks both recorded pids are alive, the site and mock API answer, and the built `assets/js/config.js` points at the mock API.

## Drive

`drive <feature>` opens a 1280×900 browser context with The Cat API and Google Maps stubbed. Features: `picker`, `choose`, `restaurants`, `history`. Cards flip on hover; the 「Choose This as lunch」 button is on the back of the card.

## Evidence

`/tmp/verify-food-picker-catmeme-evidence/<feature>/` gets `page.png` (full page), `aria.txt` and `meta.json` (action, observed names/rows, API requests). `choose` also writes `choose-modal/` with the modal open. Proof uses the real UI and checks the side effect: the `chooseVisit` POST in the mock API log and the new row in the Home history table.

## Cleanup

`cleanup` stops only the recorded site and mock API process groups and deletes `/tmp/verify-food-picker-catmeme-run/`. Evidence stays.

## Helpers

- `scripts/verify.mjs`: launch, doctor, drive, cleanup.
- `scripts/static-server.mjs`: static server for the built site.
- `scripts/mock-api.mjs`: in-memory API stand-in (verification scaffolding, started by `launch`).

## Unverified on this stand-in

- Real backend + MongoDB Atlas responses, pagination totals from Mongo, and auth on restaurant create/update/delete (the mock returns 401 for writes but the UI write flows were not driven).
- Real cat photos from The Cat API and the Google Maps embed.
