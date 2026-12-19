# ParkEase

[![CI](https://github.com/AbhiharRathore/ParkEase/actions/workflows/ci.yml/badge.svg)](https://github.com/AbhiharRathore/ParkEase/actions/workflows/ci.yml)

A vehicle parking web app. Drivers find a lot, book a free bay, and get a receipt when they leave.
Admins manage lots, watch occupancy live and see revenue.

**Live demo:** https://parkease-web-6thz.onrender.com
*(Render free tier: the first request after a quiet spell can take about a minute while the API wakes up.
Demo data resets on each redeploy.)*

## Demo logins

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Driver | `asha`, `ravi` or `meera` | `password123` |

These are created by `flask seed`. The admin comes from `ADMIN_USERNAME` and `ADMIN_PASSWORD` in
`backend/.env`; change them and run `flask seed --reset` to use your own. They are local demo values;
Render asks for a real admin password when you deploy.

## Features

**Drivers**
- Browse lots on a list and map, search by area or PIN code, sort by price, free bays or distance
- Book the first free bay in a lot with one click (one active booking per driver)
- Parking pass with a live timer, the cost so far and a QR code
- Release the bay and get a printable receipt
- Booking history with receipts, CSV export and a monthly spending chart

**Admins**
- Dashboard with bays taken, revenue today and this month, and a revenue chart per lot
- Create, edit and delete lots, picking the location on a map
- Bay grid per lot showing who is parked in each occupied bay
- Searchable driver list with booking counts

**Background jobs (Celery):** daily reminder emails, monthly HTML usage reports and CSV export.

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, React Router, Leaflet, Chart.js |
| Backend | Flask 3, Flask-SQLAlchemy, Flask-Migrate, Flask-JWT-Extended, Flask-Limiter, Celery, gunicorn |
| Database | PostgreSQL in Docker and production, SQLite for quick local runs (set by `DATABASE_URL`), optional Redis |
| Tests | pytest, Vitest, Testing Library |
| CI / deploy | GitHub Actions (ruff, pytest, ESLint, Prettier, Vitest, build), Render |

Redis is optional: without `REDIS_URL` the app runs with no cache and runs jobs inside the request.

## How it works

- **Auth:** JWT access tokens valid for 24 hours, with the role (`admin` or `user`) stored in the token.
  Passwords are hashed with Werkzeug. Login and register are rate limited. The admin account is created
  only by the seed command; nobody can register as an admin.
- **Billing:** cost = price per hour × hours parked, rounded up to the next full hour, minimum 1 hour.
- **No double booking:** two people can read the same "first free bay" at the same moment. Booking claims
  the bay with a conditional `UPDATE ... WHERE status = 'free'` inside one transaction, so only one request
  wins; the other retries once and gets `409 Conflict` if the lot is full.
- **No double release:** releasing works the same way (`WHERE left_at IS NULL`), so a double click frees
  the bay and charges for it exactly once. Both cases are covered by threaded tests in
  `backend/tests/test_reservations.py`.
- **Errors:** every error is JSON shaped as `{ "error": "message" }` with the matching status code.

## Run it with Docker

The whole stack (PostgreSQL, Redis, the API, a Celery worker and scheduler, the React app and a mail
catcher) starts with one command:

```bash
docker compose up --build
```

- App: http://localhost:8080 (nginx serves the React build and forwards `/api` to Flask)
- API: http://localhost:5000/api/health
- Emails sent by the Celery jobs: http://localhost:8025 (Mailpit)

The admin password is `admin12345` unless you set `ADMIN_PASSWORD` before starting.
`docker compose down -v` stops everything and deletes the database volume.

## Run it locally without Docker

You need Python 3.12+ and Node 20+.

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS / Linux
pip install -r requirements.txt
cp .env.example .env
flask db upgrade
flask seed                      # creates the admin and sample lots, drivers and bookings
flask run --debug               # http://localhost:5000
```

`flask seed --reset` rebuilds the database from scratch.

### Frontend

```bash
cd frontend
npm install
npm run dev                     # http://localhost:5173, proxies /api to the backend
```

## Tests

```bash
cd backend && pytest -q && ruff check .
# same suite on PostgreSQL (the database is wiped):
TEST_DATABASE_URL=postgresql://user:pass@localhost:5432/parkease_test pytest -q
cd frontend && npm test && npm run lint && npm run build
```

## API

| Method | Path | Who |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | anyone |
| GET | `/api/lots`, `/api/lots/:id/bays` | anyone |
| POST, PUT, DELETE | `/api/lots`, `/api/lots/:id` | admin |
| GET | `/api/lots/:id/spots`, `/api/users` | admin |
| POST | `/api/reservations`, `/api/reservations/:id/release` | driver |
| GET | `/api/reservations/me` | driver |
| GET | `/api/summary/admin` | admin |
| GET | `/api/summary/me` | driver |
| POST, GET | `/api/exports`, `/api/exports/:job_id` | driver |
| GET | `/api/health` | anyone |

## Project structure

```
backend/
  app.py           app factory, error handlers, security headers
  models.py        User, ParkingLot, ParkingSpot, Reservation
  routes/          auth, lots, reservations, summary, exports
  tasks.py         Celery jobs: reminders, monthly reports, CSV export
  seed.py          flask seed command
  tests/
frontend/
  src/pages/       one file per screen (admin/ and user/ for role pages)
  src/components/  shared UI: bays, lot list and map, parking pass, receipt
  src/lib/         API client, session, billing, formatting
render.yaml        Render deployment for the API and the static site
```
