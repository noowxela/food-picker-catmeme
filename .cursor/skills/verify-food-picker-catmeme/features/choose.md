# Choose lunch

Hovering a cat card flips it to the restaurant. 「Choose This as lunch」 opens a detail modal (name, address, category, map) and records the visit, which appears in the 「Other People Eat」 history table on Home.

## Sub-features

- `choose-flip` reveals the restaurant on hover.
- `choose-modal` opens the lunch detail modal.
- `choose-record` posts `chooseVisit/:id` and refreshes history.

## How to get to it (user POV)

- Home → hover a card → Choose This as lunch.

## Driving it with verify.mjs

Preconditions:

- Site and mock API healthy.

- **Choose.** Run `node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs drive choose`. It hovers the `Sushi Zanmai` card and clicks `Choose This as lunch`. `#lunchPickModal` becomes visible with `#lunchPickTitle` = `Sushi Zanmai`; `choose-modal/` evidence is captured.
- **Side effect.** Exactly one `POST /v1/restaurants/chooseVisit/r5` appears in the mock API request log.
- **History.** It reloads Home and reads `#history-list tr`; a row contains `Sushi Zanmai`.
- **Proof.** `/tmp/verify-food-picker-catmeme-evidence/choose-modal/` and `/choose/`.

## Gotchas

- Use a normal click on the button; `force: true` clicks did not open the modal.
- The mock history persists for the whole run, so repeated choose drives add repeated rows.
