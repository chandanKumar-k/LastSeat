# LastSeat — Concurrent Booking Engine

<p align="center">
  <img src="docs/images/dashboard-preview.svg" alt="LastSeat dashboard preview" width="100%">
</p>

<p align="center">
  <strong>A real-time, multi-seat booking platform built for software-engineering demonstrations.</strong><br>
  FastAPI · PostgreSQL · Redis · React · TypeScript · WebSockets · scikit-learn · Pytest
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white" alt="Python 3.14">
  <img src="https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Database-SQLite%20%2B%20PostgreSQL-336791?logo=postgresql&logoColor=white" alt="Database">
  <img src="https://img.shields.io/badge/No%20paid%20AI%20API-Local%20agent-7C3AED" alt="No paid AI API">
</p>

---

## What is LastSeat?

**LastSeat** is a local-first university elective and event-seat booking system designed to demonstrate:

- database concurrency and transaction safety,
- real-time multi-browser updates,
- scalable REST and WebSocket architecture,
- idempotent booking requests,
- low-latency UI behavior,
- safe and unsafe concurrency comparisons,
- practical machine-learning evaluation,
- and a no-paid-API local AI assistant.

The default local database is **SQLite**, so the project runs without a large database installer. **PostgreSQL** is optional for real concurrency proof and production-style testing.

> The project is built to demonstrate engineering decisions, not to claim fictional benchmark numbers. The concurrency simulator reports actual measured results from the machine running it.

---

## Dashboard Preview

<p align="center">
  <img src="docs/images/dashboard-preview.svg" alt="LastSeat professional dashboard preview" width="100%">
</p>

The interface uses a deep navy/electric-blue visual system with:

- dark and light themes,
- responsive layouts,
- hover tooltips,
- keyboard-friendly controls,
- animated live status indicators,
- loading, error, empty, and success states,
- compact SaaS-style metric cards,
- and a floating, resizable AI assistant.

---

## Complete Feature Set

### Authentication and accounts

- Email/password registration and login.
- Secure bcrypt password hashing.
- Signed JWT authentication.
- Separate administrator authorization.
- Automatic handling of expired tokens.
- Seeded demonstration administrator account.

### Events and administration

- Create university courses or events.
- Set event title, category, description, and seat capacity.
- View live event availability.
- Delete events from the Admin page.
- Admin password confirmation popup for deletion.
- Event deletion safely removes associated bookings.

### Interactive seat booking

- Select one or multiple available seats.
- Seat map renders every seat up to `total_seats`.
- Occupied seats are loaded from the database and disabled.
- Selected seats are shown together in the reservation panel.
- Reserve several seats in one atomic request.
- Reservations remain active until manually cancelled.
- Cancellation immediately releases the seat and removes the booking from My bookings.
- Booking history shows event name, seat number, status, and timestamp.

### Concurrency and database safety

- PostgreSQL `SELECT ... FOR UPDATE` row locking in safe mode.
- Database transactions keep availability and bookings atomic.
- Database constraints protect seat and availability invariants.
- Partial unique index prevents duplicate active seat reservations.
- Idempotency keys protect repeated booking requests.
- Separate unsafe simulation demonstrates a race condition.
- Multi-seat reservation is one database transaction.
- Waiting-list entries are preserved for sold-out events.

### Real-time experience

- WebSocket live event stream.
- Live availability refresh after booking/cancellation.
- Redis Pub/Sub when Redis is available.
- Process-local event fallback when Redis is unavailable.
- Live activity feed.
- No artificial delay in the production booking path.
- Asynchronous FastAPI and SQLAlchemy I/O.

### Concurrency simulator

- Run 10, 50, 100, 500, or 1000 concurrent requests.
- Isolated safe and unsafe demonstration modes.
- Actual measured:
  - throughput,
  - average latency,
  - p95 latency,
  - error rate,
  - database conflicts,
  - successful bookings,
  - duplicate bookings,
  - remaining availability.
- Request replay list for understanding event ordering.

### Demand forecasting

- Deterministic synthetic training data.
- Clearly labelled `synthetic: true`.
- Random Forest demand model.
- Simple mean-demand baseline.
- MAE, RMSE, R², feature importance, and limitations.
- No paid API or cloud model required.

### Local live AI agent

- Floating bottom-right AI symbol.
- Large, cursor-resizable popup.
- Escape-key and outside-click close behavior.
- Chat history and unfinished draft preserved across tabs.
- Clear-history button.
- Local intent-based replies.
- App tasks:
  - show events,
  - open My bookings,
  - open seat selection,
  - open Admin,
  - open forecast,
  - open concurrency simulator.
- Safe public-web text fetching.
- Private/local URL protection.
- No paid AI API or third-party generative model.

### Professional UI

- Dark and light themes.
- Deep navy and electric-blue palette.
- Smooth, purposeful animations.
- Hover details for metric cards.
- Clickable **Seats available** and **My bookings** metrics.
- Responsive desktop/mobile layouts.
- Floating AI assistant with live status.
- Loading, error, empty, and success states.

---

## Architecture

<p align="center">
  <img src="docs/images/architecture.svg" alt="LastSeat system architecture" width="100%">
</p>

```mermaid
flowchart LR
  UI[React + TypeScript + Vite] -->|REST + JWT| API[FastAPI]
  UI <-->|WebSocket| API
  API -->|Async SQL| DB[(SQLite local / PostgreSQL optional)]
  API -->|Publish / subscribe| REDIS[(Redis optional)]
  REDIS -->|Live event fan-out| API
  API --> ML[scikit-learn forecast]
  API --> AGENT[Local AI agent]
  AGENT -->|Safe public URL fetch| WEB[Public web pages]
  API --> SIM[Concurrency simulator]
  SIM -->|Separate sessions| DB
  DB -->|Locks + constraints| API
```

### Request flow

1. The browser authenticates using email/password.
2. FastAPI verifies bcrypt password hashes and issues a signed JWT.
3. The frontend sends a multi-seat booking request.
4. The backend locks the event row in safe mode.
5. The transaction checks seat occupancy and remaining capacity.
6. It inserts all selected seat bookings atomically.
7. Availability is decremented once for the complete seat set.
8. Redis or the process-local event bus publishes the live update.
9. WebSocket clients receive the update and refresh availability.
10. Cancellation releases the seat and removes the booking from current history.

---

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 19, TypeScript, Vite | Responsive interactive dashboard |
| Backend | Python 3.14, FastAPI | REST APIs, auth, WebSockets, orchestration |
| Local database | SQLite + aiosqlite | Zero-server local development |
| Production database | PostgreSQL + asyncpg | Real concurrency proof and production design |
| ORM/migrations | SQLAlchemy 2, Alembic | Typed database operations and migrations |
| Event distribution | Redis Pub/Sub | Cross-process live updates |
| Authentication | bcrypt, PyJWT | Password hashing and stateless auth |
| Machine learning | scikit-learn, NumPy | Demand forecasting demonstration |
| Testing | Pytest, pytest-asyncio, HTTPX | Unit, API, and concurrency tests |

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

### Database guarantees

- `available_seats` remains between zero and `total_seats`.
- A seat cannot be active-booked twice for the same event.
- Idempotency keys prevent repeated logical requests.
- `ON DELETE CASCADE` removes dependent records when an event is deleted.
- Multi-seat requests are committed atomically.
- PostgreSQL row locks serialize safe booking decisions.

---

## Windows 11 Setup — No Docker

### 1. Required tools

Install manually if not already present:

- Python 3.14
- Node.js 24
- Git

No Docker installation is required.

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

Default local configuration:

```ini
DATABASE_URL=sqlite+aiosqlite:///./lastseat.db
REDIS_URL=redis://localhost:6379/0
JWT_SECRET=replace-with-a-long-random-secret
CORS_ORIGINS=http://localhost:5173
```

The SQLite database is created automatically.

### 4. Seed the administrator

```powershell
cd backend
python scripts\seed_admin.py
```

Demo administrator:

```text
Email: admin@gmail.com
Password: Admin123!
```

Change this password before any real deployment.

### 5. Start the backend

```powershell
cd "C:\Users\Kumar\Documents\Downloads\REAL_TIME\backend"
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Backend URLs:

- API docs: `http://localhost:8001/docs`
- Health: `http://localhost:8001/api/health`

### 6. Start the frontend

Open a second PowerShell:

```powershell
cd "C:\Users\Kumar\Documents\Downloads\REAL_TIME\frontend"
npm install
npm run dev
```

Open:

```text
http://localhost:5173
```

### 7. Optional PostgreSQL setup

PostgreSQL is only needed for the real concurrency integration tests or production-style database behavior.

Create databases:

```powershell
psql -U postgres -c "CREATE DATABASE lastseat;"
psql -U postgres -c "CREATE DATABASE lastseat_test;"
```

Set:

```ini
DATABASE_URL=postgresql+asyncpg://postgres:your_password@localhost:5432/lastseat
TEST_DATABASE_URL=postgresql+asyncpg://postgres:your_password@localhost:5432/lastseat_test
```

Apply migrations:

```powershell
cd backend
python -m alembic upgrade head
```

### 8. Optional Redis

Redis is optional. Without Redis, LastSeat uses process-local event distribution.

With WSL:

```powershell
wsl sudo service redis-server start
```

---

## API Reference

FastAPI exposes interactive Swagger documentation at:

- `http://localhost:8001/docs`
- `http://localhost:8001/openapi.json`

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | None | Register user |
| POST | `/api/auth/login` | None | Obtain JWT |
| GET | `/api/events` | None | List events |
| POST | `/api/events` | Admin JWT | Create event |
| GET | `/api/events/{id}` | None | Event details |
| GET | `/api/events/{id}/seats` | None | Occupied seat numbers |
| DELETE | `/api/events/{id}` | Admin JWT + password | Delete event |
| POST | `/api/bookings` | JWT | Reserve one or multiple seats |
| GET | `/api/bookings/history` | JWT | Current booking history |
| POST | `/api/bookings/{id}/cancel` | JWT | Cancel and remove booking |
| POST | `/api/simulator/run` | None | Run concurrency simulation |
| GET | `/api/ml/demand` | None | Synthetic demand evaluation |
| POST | `/api/agent/chat` | Optional JWT | Local assistant tasks |
| WS | `/ws` | None | Live event stream |
| GET | `/api/health` | None | Health check |

### Multi-seat booking request

```json
{
  "event_id": "uuid-from-events",
  "seat_numbers": [4, 7, 12],
  "idempotency_key": "browser-request-123"
}
```

The response is a list of booking objects, one per reserved seat.

---

## Testing

### Run local tests

```powershell
cd "C:\Users\Kumar\Documents\Downloads\REAL_TIME\backend"
python -m pytest -q
```

### Run PostgreSQL integration tests

```powershell
$env:TEST_DATABASE_URL = "postgresql+asyncpg://postgres:your_password@localhost:5432/lastseat_test"
python -m pytest -m integration -q
```

The PostgreSQL tests prove:

- exactly one user receives the final available seat,
- no double booking occurs,
- idempotent repeats return the same booking,
- unsafe mode demonstrates the race,
- and multi-seat transactions reserve all requested seats together.

If PostgreSQL is unavailable, integration tests skip and clearly report the reason.

---

## Concurrency Benchmark Method

The simulator:

1. Creates distinct synthetic users.
2. Sets the selected event to one available seat.
3. Starts all requests together using `asyncio.gather`.
4. Uses a separate SQLAlchemy session per request.
5. Records real wall-clock start/end time and result.
6. Calculates throughput as request count / elapsed seconds.
7. Calculates average and p95 request latency.
8. Counts successes, rejection, conflict, error, and duplicate-booking outcomes.

Safe mode uses row locking. Unsafe mode widens the read/write race to demonstrate overbooking.

### Performance expectations

LastSeat is designed for low-latency local interaction:

- asynchronous FastAPI and SQLAlchemy I/O,
- no artificial delay in the production booking path,
- compact JSON payloads,
- direct WebSocket updates,
- database-side invariants,
- and no paid remote AI model.

Actual throughput and latency depend on the local CPU, database engine, connection pool, network, and concurrent request count. The UI reports measured values rather than hardcoded success metrics.

---

## Local AI Agent

The floating assistant is intentionally a **mini local assistant**, not a paid generative ChatGPT replacement.

It supports:

- greetings and help,
- live event lookup,
- booking lookup,
- page navigation,
- seat-selection guidance,
- public web text fetching,
- private/local URL blocking,
- chat history persistence,
- draft persistence,
- and clear-history behavior.

The assistant does not send messages to a third-party AI provider.

---

## Technical Decisions and Trade-offs

| Decision | Reason | Trade-off |
|---|---|---|
| PostgreSQL row lock | Serializes final-seat decisions | Higher contention latency |
| SQLite local default | Zero-server local setup | Not a concurrency proof database |
| Database constraints | Protects invariants outside application code | Requires explicit error handling |
| Idempotency key | Safe network retries | Key retention policy required |
| Optional Redis | Cross-process event fan-out | Redis outage falls back to local bus |
| JWT | Stateless APIs | Revocation requires blacklist or short expiry |
| bcrypt | Secure password hashing | CPU cost intentionally slows login |
| Local AI rules | No paid API or external model | Limited to supported intents and tools |
| Synthetic ML data | Zero-cost demonstration | Cannot claim real-world accuracy |

---

## Interview Questions and Answers

### Why does row locking prevent overbooking?

`SELECT ... FOR UPDATE` locks the event row. Competing transactions wait, then read the updated availability and cannot reserve the final seat twice.

### Why use database constraints if the application locks?

Constraints protect the invariant from future code paths, direct database writes, and application bugs.

### Why is idempotency separate from active-seat protection?

Idempotency makes repeated logical requests return the same result. Seat uniqueness prevents different request keys from creating duplicate active seat reservations.

### Why is Redis optional?

Correctness is in PostgreSQL. Redis only improves cross-process live-event fan-out. Without Redis, WebSockets remain process-local.

### How does multi-seat reservation stay atomic?

All selected seat inserts and the availability decrement occur in one database transaction. If one operation fails, PostgreSQL rolls back the complete request.

### How would this scale?

Run multiple FastAPI workers behind a load balancer, use Redis for WebSocket fan-out, keep PostgreSQL as source of truth, and size connection pools to database capacity.

### What are the benchmark limitations?

The benchmark is local and machine-dependent. It does not include a production load balancer, distributed workers, or a remote database. Results should be repeated and reported as median/p95 values.

---

## Project Structure

```text
backend/
  app/
    auth.py
    booking.py
    config.py
    db.py
    events.py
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
    architecture.svg
    dashboard-preview.svg
```

---

## Security and Production Notes

- Replace the demo JWT secret and administrator password.
- Use HTTPS and secure cookies for deployment.
- Add rate limiting and account lockout to public endpoints.
- Use a dedicated least-privilege PostgreSQL role.
- Run migrations separately from application startup.
- Keep the unsafe simulator behind admin authorization in production.
- Define idempotency-key retention and cleanup policies.
- Add audit logging and monitoring before real deployment.

---

## License

This project is intended for local demonstration and software-engineering portfolio use. Add your preferred license before publishing publicly.
