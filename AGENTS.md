# Agent notes — food-picker-catmeme

Frontend: static HTML/jQuery in `frontend/` (built by `frontend/scripts/build-static-site.sh`, deployed by `.github/workflows/pages.yml`). Backend: Express + Mongoose in `backend/` (lint + Jest in `.github/workflows/backend-ci.yml`, which needs MongoDB).

## Rules

| Rule | Enforced by |
| --- | --- |
| POST, PATCH and DELETE on `/v1/restaurants` require `auth('manageRestaurants')`. | `.github/workflows/ci.yml` step `Restaurant write routes require auth` (`scripts/check-restaurant-auth.mjs`) |
| The frontend static build succeeds and writes `index.html` and `assets/js/config.js`. | `.github/workflows/ci.yml` step `Build frontend static site` |
| Backend lint and tests pass. | `.github/workflows/backend-ci.yml` |
| UI changes are proven by driving the built site with evidence; mock-API runs are reported as stand-ins. | `.cursor/skills/verify-food-picker-catmeme/SKILL.md` |
| Never commit `frontend/.env` or `backend/.env`. | `.gitignore` |
