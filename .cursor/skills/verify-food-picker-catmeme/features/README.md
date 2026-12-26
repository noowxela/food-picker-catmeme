# food-picker-catmeme verification map

Maintained source for verifying the lunch picker UI. The harness uses a mock API and stubbed cat images (see SKILL.md).

## Baseline preconditions

- `launch` serves the built site at `http://127.0.0.1:4340` with the mock API on `127.0.0.1:4341`; `doctor` passes.
- Mock seed: Nasi Lemak Antarabangsa, Restoran Kin Kin (Noodle), Village Park Restaurant, Madras Lane Curry Mee (Noodle), Sushi Zanmai (Japanese), Devi's Corner.

## Features

- [Random picker and filters](./picker.md): cards on Home, filter by Category + FindFood, Reset, Refresh cats.
- [Choose lunch](./choose.md): hover a card, Choose This as lunch, detail modal, history row.
- [Restaurant list](./restaurants.md): Restaurants page list and search.
- [History pages](./history.md): Home history table and the history.html template.
