# ParkEase

[![CI](https://github.com/AbhiharRathore/ParkEase/actions/workflows/ci.yml/badge.svg)](https://github.com/AbhiharRathore/ParkEase/actions/workflows/ci.yml)

A parking reservation app: drivers find a lot on a map, book the next free bay and get billed by the hour when they leave. Admins manage lots and see occupancy and revenue at a glance.

**Live demo:** https://parkease-web-6thz.onrender.com
*(Render free tier: the first request after a quiet spell can take about a minute while the API wakes up. Demo data resets on each redeploy.)*

## Features

- **Drivers:** browse lots on a Leaflet map, book a bay with your vehicle number, see a live parking pass, release it and get a receipt, and view your booking history.
- **Admins:** create, edit and delete lots (with map location and price per hour), see every bay's status, list users, and view summary charts (Chart.js).
- **Background jobs (Celery):** daily reminder emails, monthly HTML usage reports, and CSV export of a user's bookings.
- **Security:** JWT auth with `admin` and `user` roles, and rate limiting on login and register.

## How bookings stay correct

Two people can read the same "first free bay" at the same moment. Booking claims the bay with a conditional `UPDATE ... WHERE status = 'free'`, so only one request can win; the loser retries the next free bay or gets a clear "lot is full" error. Releasing works the same way (`WHERE left_at IS NULL`), so a double click frees the bay and charges for it exactly once. Both cases are covered by threaded tests in `backend/tests/test_reservations.py`.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, shadcn/ui, Leaflet, Chart.js, Vitest |
| Backend | Flask 3, SQLAlchemy, Flask-Migrate, Flask-JWT-Extended, Flask-Limiter, Celery, gunicorn |
| Data | SQLite by default (any SQLAlchemy URL works), optional Redis for caching and the job queue |
| CI | GitHub Actions: ruff + pytest for the backend; ESLint, Prettier, Vitest and a production build for the frontend |

Redis is optional: without `REDIS_URL` the app runs with no cache and runs jobs inside the request.

## Run it locally

**Backend** (Python 3.12):

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env          # then set SECRET_KEY, JWT_SECRET_KEY and ADMIN_PASSWORD
flask db upgrade
flask seed                    # creates the admin account and demo lots
flask run                     # http://localhost:5000
```

**Frontend** (Node 20):

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

**Tests:**

```bash
cd backend && pytest -q
cd frontend && npm test
```

## Project layout

```
backend/    Flask API: routes/, models.py, tasks.py (Celery), migrations/, tests/
frontend/   React + TypeScript SPA: pages/, components/, lib/
render.yaml Render deployment blueprint
```
