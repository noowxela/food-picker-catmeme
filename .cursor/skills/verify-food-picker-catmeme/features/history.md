# History pages

Pick history is shown on Home under 「Other People Eat」 (`#history-list`). The nav item 「Lunch Pick History」 opens `history.html`, which is a static template page.

## Sub-features

- `history-home` lists recent picks on Home.
- `history-page` opens `history.html` from the nav.

## How to get to it (user POV)

- Home, scroll to 「Other People Eat」.
- Nav → Lunch Pick History.

## Driving it with verify.mjs

Preconditions:

- Site and mock API healthy.

- **Home table.** Covered by `drive choose`, which checks `#history-list`.
- **History page.** Run `node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs drive history`. It opens `/history.html` and records the page; it currently shows template text, not picks.

## Gotchas

- Do not treat `history.html` as proof of pick history; check `#history-list` on Home.
