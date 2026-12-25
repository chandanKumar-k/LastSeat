# LastSeat — Concurrent Booking Engine

<img width="1906" height="971" alt="image" src="https://github.com/user-attachments/assets/c01b7c79-351d-44db-95a2-87590611e6aa" />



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

LastSeat demonstrates real-time university event booking, concurrent seat reservations and transaction safety.

- Select multiple seats, view bookings and cancel reservations.
- Receive live availability updates over WebSockets, with optional Redis Pub/Sub.
- Compare safe and unsafe booking in the concurrency lab.
- Explore synthetic demand forecasts and a local AI assistant.
- Switch between dark and light modes from the header.

## Screenshots

### Seat selection · Light mode

<img width="1903" height="975" alt="image" src="https://github.com/user-attachments/assets/9ed19b14-60f2-4c1b-9d29-cf1af327da3c" />

### Demand forecasting · Dark mode

<img width="1910" height="973" alt="image" src="https://github.com/user-attachments/assets/6df437f2-13ad-4be1-aaa1-14d8b25136f9" />

## Architecture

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

The API handles authentication and bookings. PostgreSQL supports row locking for safe booking; SQLite is the default for local setup. Redis is optional.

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

## Technology Stack

| Layer | Tools |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Backend | FastAPI, SQLAlchemy, Alembic |
| Storage | SQLite, PostgreSQL, optional Redis |
| ML and testing | scikit-learn, Pytest, HTTPX |

## Local Setup

Install Python 3.14 and Node.js 24, then run from the project root in PowerShell.

~~~powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
Copy-Item backend\.env.example backend\.env
cd backend
python scripts\seed_admin.py
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
~~~

In a second terminal, from the project root.

~~~powershell
cd frontend
npm install
npm run dev
~~~

Open [LastSeat](http://localhost:5173) or the [API docs](http://localhost:8001/docs). The seed script creates a demo administrator. Change the demo credentials and JWT secret before deployment.

## Testing

From the backend directory.

~~~powershell
python -m pytest -q
~~~

For PostgreSQL integration tests, configure `TEST_DATABASE_URL` with a dedicated test database and run `python -m pytest -m integration -q`.

## Deployment Notes

Use PostgreSQL for production-style locking, configure a strong JWT secret and restrict unsafe simulations before public deployment. Forecasts use synthetic data and have limited real-world applicability.
