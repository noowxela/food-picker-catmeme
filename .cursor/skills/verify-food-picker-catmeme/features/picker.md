# Random picker and filters

Home shows up to 10 random restaurants as cat cards. The user filters by Name, Address or Category and presses FindFood, or Reset to clear.

## Sub-features

- `picker-load` shows one card per random restaurant.
- `picker-filter` narrows cards with the filters and FindFood.
- `picker-reset` clears filters and reloads random cards.
- `picker-refresh-cats` loads new cat images (max 3 clicks per rolling 20 seconds).

## How to get to it (user POV)

- Open `/` or Home in the nav.

## Driving it with verify.mjs

Preconditions:

- Site and mock API healthy.

- **Load.** Run `node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs drive picker`. Heading `Restaurant Random Picker`; `#catList .info-card` count is 6 with the mock seed.
- **Filter.** It fills `#filter_category` with `Noodle` and clicks `FindFood`. Cards become exactly `Restoran Kin Kin` and `Madras Lane Curry Mee`.
- **Proof.** `/tmp/verify-food-picker-catmeme-evidence/picker/`.

## Gotchas

- Cards render only after cat images arrive; if the cat stub fails, no cards appear.
- The last draw is kept in `sessionStorage`; each drive uses a fresh context.
