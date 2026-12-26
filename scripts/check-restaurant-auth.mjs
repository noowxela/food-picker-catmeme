#!/usr/bin/env node
// Fails if a write route on /v1/restaurants is declared without the auth() middleware.
// Background: POST /, PATCH /:id and DELETE /:id were public until c1b9ef9 (Dec 2026).
// chooseVisit stays public on purpose, so only create/update/delete handlers are checked.
import fs from 'node:fs';
const file = 'backend/src/routes/v1/restaurant.route.js';
const src = fs
  .readFileSync(file, 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/[^\n]*/g, '')
  .replace(/\s+/g, ' ');
const problems = [];
for (const [method, handler] of [['post', 'createRestaurant'], ['patch', 'updateRestaurant'], ['delete', 'deleteRestaurant']]) {
  const re = new RegExp(`\\.${method}\\(([^;]*?)restaurantController\\.${handler}`, 'g');
  let m;
  let found = 0;
  while ((m = re.exec(src))) {
    found++;
    if (!/auth\(/.test(m[1])) problems.push(`${method.toUpperCase()} ${handler} has no auth() middleware`);
  }
  if (!found) problems.push(`no ${method.toUpperCase()} ${handler} route found in ${file}; update scripts/check-restaurant-auth.mjs if routes moved`);
}
if (problems.length) {
  console.error(`${file}: restaurant write routes must require auth('manageRestaurants'):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`${file}: POST/PATCH/DELETE restaurant routes require auth`);
