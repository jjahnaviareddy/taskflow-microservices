# TaskFlow

A task management platform, restructured from a single fullstack app into a
small **microservices** system with an **ATDD** (acceptance test-driven
development) suite sitting on top of it.

```
┌────────────┐      REST       ┌──────────────┐      REST (fire-and-forget)     ┌────────────────────┐
│  Frontend  │ ───────────────▶│   Core API    │ ───────────────────────────────▶│ Notification Service│
│  (React)   │ ◀─────────────── │ (tasks, auth) │                                  │ (logs + serves      │
└────────────┘      REST        └──────┬───────┘                                  │  notifications)      │
                                        │                                          └─────────┬───────────┘
                                        ▼                                                     ▼
                                 SQLite (tasks.db)                                    SQLite (notifications.db)
```

## Why two services

- **Core API** owns tasks and authentication. It is the system of record.
- **Notification Service** owns delivery of "a thing happened" messages
  (task created, task completed, task overdue). It has its own datastore and
  its own HTTP surface, and knows nothing about how tasks are stored — it
  only understands the notification events it's told about.
- The Core API talks to the Notification Service over HTTP the same way it
  would talk to any other independently-deployable service (a message queue
  such as RabbitMQ/SQS is a drop-in replacement for the HTTP call in
  `services/core-api/src/notifier.ts` — swapping it out is a natural
  "what would you change" interview answer).
- Each service has its own `package.json`, `Dockerfile`, and database, and
  can be deployed, scaled, and restarted independently. `docker-compose.yml`
  runs all three (frontend, core API, notification service) together.

## What's genuinely new here vs. the original single app

| Before | After |
|---|---|
| One Express app doing auth + tasks + "send an email" inline | Two independently deployable services with their own DBs, contracts, and Dockerfiles |
| Manual/unit tests only | A Gherkin **ATDD** suite (`tests/acceptance`) that drives the system through its public HTTP contracts, in business language, and asserts on cross-service outcomes (e.g. "completing a task produces a notification") |
| No documented service boundary | An explicit HTTP contract between services (`POST /internal/notify`), versioned and testable in isolation |

## Project layout

```
taskflow/
├── services/
│   ├── core-api/              # Express + TypeScript, SQLite, JWT auth, task CRUD
│   └── notification-service/  # Express + TypeScript, SQLite, receives + serves notifications
├── frontend/                  # React + Vite dashboard
├── tests/acceptance/          # Cucumber.js ATDD suite (Gherkin features + step defs)
├── docker-compose.yml
└── README.md
```

## Running it

### Option 1 — Docker Compose (all three services)

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Core API: http://localhost:4000
- Notification Service: http://localhost:4100

### Option 2 — Run services individually (for development)

```bash
# terminal 1
cd services/notification-service && npm install && npm run dev

# terminal 2
cd services/core-api && npm install && npm run dev

# terminal 3
cd frontend && npm install && npm run dev
```

### Running the ATDD suite

The acceptance tests spin up both backend services in-process (no Docker
needed) and drive them purely through HTTP, exactly as a real client would.

```bash
cd tests/acceptance
npm install
npm test
```

Feature files live in `tests/acceptance/features/*.feature` — read those
first, they're written in plain business language on purpose:

- `task-management.feature` — registering, logging in, creating/completing/
  deleting tasks, authorization rules
- `notifications.feature` — cross-service behavior: creating and completing
  a task in the Core API results in a notification appearing in the
  Notification Service

## Talking points for interviews

1. **Service boundary reasoning**: notifications are a separate concern
   with a different scaling profile (bursty, retryable, can fail without
   losing task data) — that's why it's its own service with its own store,
   not a table in the same database.
2. **Resilience**: the Core API's call to the Notification Service is
   wrapped so that a notification-service outage never blocks or fails a
   task operation (see `notifier.ts` — it's fire-and-forget with a timeout
   and a swallowed error, logged not thrown). Worth discussing what you'd
   add next: an outbox table + retry queue instead of a bare HTTP call.
3. **ATDD vs. unit tests**: the Gherkin features describe *behavior the
   business cares about* ("a user is notified when their task is
   completed"), independent of implementation, and they exercise the real
   HTTP boundary between the two services — so they catch integration bugs
   that unit tests, which mock the other service, would miss.
4. **What you'd do with more time**: replace the HTTP notify call with a
   message queue for guaranteed delivery, add a shared OpenAPI contract,
   add per-service CI pipelines, move from SQLite to Postgres per service.
