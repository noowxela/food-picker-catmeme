# Restaurant list

The Restaurants page lists restaurants in a table with search by Name, Address, Category, pagination, and Add Restaurant / Info / Delete actions.

## Sub-features

- `restaurants-list` shows the table.
- `restaurants-search` filters rows.
- `restaurants-crud` add, edit, delete (writes need auth on the real API; not driven).

## How to get to it (user POV)

- Nav → Restaurants.

## Driving it with verify.mjs

Preconditions:

- Site and mock API healthy.

- **Open.** Run `node .cursor/skills/verify-food-picker-catmeme/scripts/verify.mjs drive restaurants`. It clicks `Restaurants` in the nav; `#restaurant-list tr` has 6 rows.
- **Search.** It fills the first filter with `Sushi` and clicks `search`. One row remains: `Sushi Zanmai`.
- **Proof.** `/tmp/verify-food-picker-catmeme-evidence/restaurants/`.

## Gotchas

- Since Dec 2026, create/update/delete on `/v1/restaurants` require auth; anonymous writes get 401.
