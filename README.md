# LastSeat — Concurrent Booking Engine

<p align="center">
  <img src="docs/images/overview.png" alt="LastSeat dashboard overview" width="100%">
</p>

<p align="center">
  <strong>A real-time, multi-seat university booking platform built for software-engineering demonstrations.</strong><br>
  FastAPI · PostgreSQL · SQLite · Redis · React · TypeScript · WebSockets · scikit-learn · Pytest
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white" alt="Python 3.14">
  <img src="https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/No%20paid%20AI%20API-Local%20agent-7C3AED" alt="No paid AI API">
</p>

---

## Overview

LastSeat demonstrates database concurrency, real-time booking, transaction safety, and system design in a university elective/event-seat platform.

It includes:

- JWT authentication and secure bcrypt passwords.
- Course/event creation and admin-only deletion.
- One-seat and multi-seat booking.
- Persistent reservations until manual cancellation.
- Waiting-list handling.
- Idempotent booking requests.
- PostgreSQL locking and database constraints.
- Safe and unsafe concurrency simulations.
- Real measured throughput, latency, p95, conflicts, and error rates.
- WebSocket live updates with optional Redis fan-out.
- Synthetic demand forecasting with baseline comparison.
- A local, no-paid-API AI assistant.
- Responsive dark/light SaaS dashboard.

> SQLite is the default local database for easy setup. PostgreSQL remains available for real concurrency integration tests and production-style behavior.

---

## Application Screenshots

### Overview dashboard

<p align="center">
  <img src="docs/images/overview.png" alt="LastSeat overview dashboard" width="100%">
</p>

### Interactive seat selection

<p align="center">
  <img src="docs/images/seat-selection.png" alt="LastSeat seat selection" width="100%">
</p>

### Concurrency laboratory

<p align="center">
  <img src="docs/images/concurrency-lab.png" alt="LastSeat concurrency simulator" width="100%">
</p>

### Demand forecasting

<p align="center">
  <img src="docs/images/demand-forecast.png" alt="LastSeat demand forecasting" width="100%">
</p>

### Floating live AI agent

<p align="center">
  <img src="docs/images/ai-agent.png" alt="LastSeat live AI agent" width="100%">
</p>

---

## Architecture

<p align="center">
  <img src="docs/images/architecture.svg" alt="LastSeat architecture diagram" width="100%">
</p>

```mermaid
flowchart LR
  UI[React + TypeScript + Vite] -->|REST / JWT| API[FastAPI]
  UI <-->|WebSocket| API
  API -->|Async SQL| DB[(SQLite local / PostgreSQL optional)]
  API -->|Pub/Sub| REDIS[(Redis optional)]
  REDIS -->|Live event fan-out| API
  API --> ML[scikit-learn forecast]
  API --> AGENT[Local AI agent]
  AGENT -->|Safe public URL fetch| WEB[Public web pages]
  API --> SIM[Concurrency simulator]
  SIM -->|Separate sessions| DB
  DB -->|Locks + constraints| API
```

### Main request flow

1. The browser authenticates with email/password.
2. FastAPI verifies bcrypt hashes and issues a JWT.
3. A multi-seat request is sent with an idempotency key.
4. Safe booking locks the event row with `SELECT ... FOR UPDATE`.
5. The transaction checks seat occupancy and remaining capacity.
6. All selected seat inserts and the availability decrement commit together.
7. Redis or the process-local event bus publishes the live update.
8. WebSocket clients refresh their availability.

---

## Database Schema

```mermaid
erDiagram
  USERS ||--o{ BOOKINGS : creates
  EVENTS ||--o{ BOOKINGS : contains
  EVENTS ||--o{ WAITING_LIST : has
  USERS ||--o{ WAITING_LIST : joins

  USERS {
    uuid id PK
    varchar email UK
    varchar name
    varchar password_hash
    boolean is_admin
    timestamptz created_at
  }

  EVENTS {
    uuid id PK
    varchar title
    text description
    varchar category
    integer total_seats
    integer available_seats
    timestamptz starts_at
  }

  BOOKINGS {
    uuid id PK
    uuid event_id FK
    uuid user_id FK
    enum status
    varchar idempotency_key
    integer seat_number
    timestamptz expires_at
  }

  WAITING_LIST {
    uuid id PK
    uuid event_id FK
    uuid user_id FK
    integer position
  }
```

### Important guarantees

- Availability stays between zero and total capacity.
- A seat cannot have two active reservations.
- Idempotency protects repeated logical requests.
- Multi-seat booking is one atomic transaction.
- PostgreSQL row locking serializes safe booking decisions.
- Foreign keys use `ON DELETE CASCADE`.

---

## Core Features

### Booking

- Select one or multiple seats.
- Occupied seats are loaded from the database.
- Reservation remains active until manual cancellation.
- Canceling releases the seat and removes it from My bookings.
- Booking history shows event, seat, status, and timestamp.

### Concurrency

- Safe mode uses PostgreSQL row locking.
- Unsafe mode intentionally demonstrates the race.
- Supports 10, 50, 100, 500, and 1000 concurrent requests.
- Reports real throughput, average latency, p95, conflicts, errors, and duplicate bookings.

### Real-time UI

- WebSocket live updates.
- Redis fan-out when available.
- Process-local fallback without Redis.
- Dark/light themes.
- Hoverable and clickable metric cards.
- Loading, error, empty, and success states.
- Responsive layouts.

### AI and forecasting

- Floating, cursor-resizable AI assistant.
- Preserved chat history and unfinished draft.
- Local intent rules and safe public-web text fetching.
- No paid API or third-party generative model.
- Synthetic Random Forest demand forecast.
- Mean-demand baseline with MAE, RMSE, R², and limitations.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Backend | Python 3.14, FastAPI |
| Local database | SQLite + aiosqlite |
| Production database | PostgreSQL + asyncpg |
| ORM/migrations | SQLAlchemy 2, Alembic |
| Event distribution | Redis Pub/Sub |
| Authentication | bcrypt, PyJWT |
| Machine learning | scikit-learn, NumPy |
| Testing | Pytest, pytest-asyncio, HTTPX |

---

## Windows 11 Setup — No Docker

### 1. Install tools

Install:

- Python 3.14
- Node.js 24
- Git

### 2. Create the Python environment

```powershell
cd "C:\Users\Kumar\Documents\Downloads\REAL_TIME"
py -3.14 -m venv .venv
Set-ExecutionPolicy -Scope Process Bypass
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r backend\requirements.txt
```

### 3. Configure the backend

```powershell
Copy-Item backend\.env.example backend\.env
```

Default local database:

```ini
DATABASE_URL=sqlite+aiosqlite:///./lastseat.db
REDIS_URL=redis://localhost:6379/0
JWT_SECRET=replace-with-a-long-random-secret
CORS_ORIGINS=http://localhost:5173
```

### 4. Seed the admin account

```powershell
cd backend
python scripts\seed_admin.py
```

```text
Email: admin@gmail.com
Password: Admin123!
```

Change the demo password before real deployment.

### 5. Start backend and frontend

Terminal 1:

```powershell
cd "C:\Users\Kumar\Documents\Downloads\REAL_TIME\backend"
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Terminal 2:

```powershell
cd "C:\Users\Kumar\Documents\Downloads\REAL_TIME\frontend"
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

API documentation:

```text
http://localhost:8001/docs
```

### Optional PostgreSQL

PostgreSQL is only required for real concurrency integration tests or production-style database behavior.

```powershell
psql -U postgres -c "CREATE DATABASE lastseat;"
psql -U postgres -c "CREATE DATABASE lastseat_test;"
```

Set the database URL in `backend\.env`, then:

```powershell
cd backend
python -m alembic upgrade head
```

---

## API Reference

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | None | Register |
| POST | `/api/auth/login` | None | Obtain JWT |
| GET | `/api/events` | None | List events |
| POST | `/api/events` | Admin JWT | Create event |
| GET | `/api/events/{id}/seats` | None | Occupied seat numbers |
| DELETE | `/api/events/{id}` | Admin JWT + password | Delete event |
| POST | `/api/bookings` | JWT | Reserve multiple seats |
| GET | `/api/bookings/history` | JWT | Current bookings |
| POST | `/api/bookings/{id}/cancel` | JWT | Cancel booking |
| POST | `/api/simulator/run` | None | Run concurrency simulation |
| GET | `/api/ml/demand` | None | Demand metrics |
| POST | `/api/agent/chat` | Optional JWT | Local assistant |
| WS | `/ws` | None | Live updates |
| GET | `/api/health` | None | Health check |

### Multi-seat request

```json
{
  "event_id": "uuid-from-events",
  "seat_numbers": [4, 7, 12],
  "idempotency_key": "browser-request-123"
}
```

The response is a list containing one booking object per seat.

---

## Testing

```powershell
cd "C:\Users\Kumar\Documents\Downloads\REAL_TIME\backend"
python -m pytest -q
```

Run PostgreSQL integration tests:

```powershell
$env:TEST_DATABASE_URL = "postgresql+asyncpg://postgres:your_password@localhost:5432/lastseat_test"
python -m pytest -m integration -q
```

The integration tests verify:

- exactly one user receives the final available seat,
- no duplicate active booking occurs,
- idempotent repeats return the same booking,
- unsafe mode demonstrates the race,
- and multi-seat transactions reserve all requested seats together.

---

## Benchmark Method

The simulator:

1. Creates distinct synthetic users.
2. Sets the event to one available seat.
3. Starts all requests together.
4. Uses a separate SQLAlchemy session per request.
5. Records real wall-clock time and result.
6. Calculates throughput, average latency, and p95.
7. Counts success, rejection, conflict, error, and duplicate outcomes.

Actual results depend on the CPU, database engine, connection pool, network, and request count. The UI reports measured values rather than hardcoded metrics.

---

## Interview Questions

### Why does row locking prevent overbooking?

`SELECT ... FOR UPDATE` locks the event row. Competing transactions wait, then read updated availability and cannot reserve the final seat twice.

### Why use database constraints with application locking?

Constraints protect invariants from future code paths, direct database writes, and application bugs.

### Why is idempotency separate from seat uniqueness?

Idempotency makes repeated logical requests return the same result. Seat uniqueness prevents different request keys from creating duplicate active reservations.

### Why is Redis optional?

PostgreSQL supplies correctness. Redis only improves cross-process live-event fan-out. Without Redis, WebSockets remain process-local.

### How do multi-seat bookings stay atomic?

All selected seat inserts and the availability decrement occur in one database transaction. Failure rolls back the complete request.

### How would this scale?

Run multiple FastAPI workers behind a load balancer, use Redis for WebSocket fan-out, keep PostgreSQL as source of truth, and size connection pools to database capacity.

---

## Project Structure

```text
backend/
  app/
    auth.py
    booking.py
    config.py
    db.py
    main.py
    models.py
    schemas.py
    routes/
      agent.py
      auth.py
      bookings.py
      events.py
      ml.py
      simulator.py
      ws.py
  alembic/
  scripts/
  tests/

frontend/
  src/
    App.tsx
    api.ts
    main.tsx
    styles.css

docs/
  images/
    overview.png
    seat-selection.png
    concurrency-lab.png
    demand-forecast.png
    ai-agent.png
    architecture.svg
```

---

## Security Notes

- Replace the demo JWT secret and administrator password.
- Use HTTPS and secure cookies for deployment.
- Add rate limiting and account lockout to public endpoints.
- Use a least-privilege PostgreSQL role.
- Run migrations separately from application startup.
- Keep unsafe simulation behind admin authorization in production.
- Define idempotency-key retention and cleanup policies.

