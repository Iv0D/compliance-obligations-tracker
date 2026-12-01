# Compliance Obligations Tracker | RegTech platform

**[Live demo](https://compliance-obligations-tracker-demo.onrender.com/)**

Track what your company needs to file, when it is due, its current status, and its supporting documents. The backend isolates the rules for status transitions, document requirements, overdue calculation, audit history, tax ID masking, and optimistic locking. The Next.js frontend supports English and Spanish.

Assign owners to legal and regulatory obligations and keep an auditable history of compliance activity.

## How to run

**Requirements.** Python 3.11 or later, Node.js 22.13+ or 24 with npm, and Docker running with Docker Compose.

### Backend and database

Run these commands in a terminal from the repository root.

```bash
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -e ".[dev]"
docker compose up -d --wait db
.venv/bin/uvicorn src.main:app --reload
```

The backend connects to the local PostgreSQL instance from Docker Compose and creates its tables on startup. Set `DATABASE_URL` before starting Uvicorn to use a different database. Check [`/health`](http://localhost:8000/health) and explore the API in [Swagger UI](http://localhost:8000/docs).

### Frontend

Leave the backend running and open another terminal at the repository root.

```bash
cd frontend
npm ci
cp .env.local.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app redirects to `/es` and connects to the API at `http://localhost:8000`. If the API runs at a different address, set `NEXT_PUBLIC_API_URL` in `.env.local`.

### Demo data

With the backend running, run this command from the repository root to load the four fictional obligations in [`backend/demo-obligations.json`](backend/demo-obligations.json).

```bash
python3 backend/load_demo.py
```

Reload the dashboard to see the obligations. Each run creates four new records in the `pending` state. You can adjust the fixed sample dates in the JSON before loading it.

### Demo deployment

The [Render Blueprint](render.yaml) deploys the frontend and API in a single Docker service. On startup, the service creates a temporary SQLite database and loads four fictional records. The demo is shared and resets when the service restarts.

Run the following commands from the repository root to try the same configuration locally.

```bash
docker build -t compliance-tracker-demo .
docker run --rm -p 3000:3000 compliance-tracker-demo
```

Open [http://localhost:3000](http://localhost:3000). To publish a demo instance, create a Blueprint in Render and select the repository and branch containing `render.yaml`.

## Stack

- **Backend** uses FastAPI, Pydantic, SQLAlchemy, and PostgreSQL, with SQLite for tests and the demo container. Layers follow `domain` → `application` → `infrastructure` + `interfaces/http`.
- **Frontend** uses Next.js (App Router), React, strict TypeScript, and Tailwind. It uses Server Components by default, Server Actions for mutations, and a local translation dictionary.

## Project structure

```
backend/src/
  domain/            pure business rules with no HTTP or database dependencies
    entities/        Obligation, Document, AuditEvent
    value_objects/   Status, ObligationType, CompanyTaxId
    services/        state machine, overdue calculation, tax ID masking
    errors/          domain errors
  application/       use cases, repository ports, and DTOs
  infrastructure/    SQLAlchemy models, PostgreSQL repositories, sessions, logging
  interfaces/http/   FastAPI routes, schemas, mappers, error model
  config/            settings + logging
  main.py            entrypoint (create_app)

frontend/src/
  app/[locale]/            dashboard, detail, create, and edit pages plus loading and error states
  features/obligations/    API client, Server Actions, form
  components/              UI primitives
  i18n/                    English and Spanish dictionaries and provider
  lib/                     HTTP client and types
  middleware.ts            locale redirect
```

## Diagrams

### Architecture (layers and patterns)

![Architecture diagram](docs/diagrams/01-architecture.png)

Editable source is available in [`docs/diagrams/01-architecture.excalidraw`](docs/diagrams/01-architecture.excalidraw).

### State machine

<p align="center">
  <img src="docs/diagrams/02-state-machine.png" alt="State machine diagram" width="720" />
</p>

Editable source is available in [`docs/diagrams/02-state-machine.excalidraw`](docs/diagrams/02-state-machine.excalidraw).

The domain derives `overdue` from `due_date` and `status`.

## Data model (three tables)

| Table | Fields | Relationship |
|-------|--------|----------|
| `obligations` | `id` · `type` · `title` · `description` · `status` · `due_date` · `owner` · `requires_document` · `company_tax_id` · `version` · `created_at` · `updated_at` · `deleted_at` | — |
| `documents` | `id` · `obligation_id` (FK) · `filename` · `mock_url` · `created_at` | an obligation **has** documents |
| `audit_events` | `id` · `obligation_id` (FK) · `from_status` · `to_status` · `changed_at` | an obligation **records** events |

The database stores the full `company_tax_id`. API responses expose a masked value (`••••6789`), and logs omit the tax ID. Soft deletion sets `deleted_at` and clears `company_tax_id` while preserving audit history.

```mermaid
erDiagram
    OBLIGATION ||--o{ DOCUMENT : has
    OBLIGATION ||--o{ AUDIT_EVENT : records

    OBLIGATION {
        uuid id PK
        string type
        string title
        string description
        string status
        date due_date
        string owner
        boolean requires_document
        string company_tax_id
        int version
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    DOCUMENT {
        uuid id PK
        uuid obligation_id FK
        string filename
        string mock_url
        datetime created_at
    }

    AUDIT_EVENT {
        uuid id PK
        uuid obligation_id FK
        string from_status
        string to_status
        datetime changed_at
    }
```

## Domain rules

| Rule | Location |
|-------|-----------|
| State machine (`pending → in_progress → submitted → done` + rework and reopening) | `domain/value_objects/status.py` + `domain/services/state_machine.py` |
| Document requirement (`submitted` requires an attachment when `requires_document` is true) | `domain/services/state_machine.py` |
| Derived overdue flag | `domain/services/overdue.py` |
| Tax ID masking | `domain/value_objects/company_tax_id.py` + `domain/services/tax_id_masking.py` |
| Audit trail (previous and new status plus timestamp) | `application/use_cases/change_status.py` |
| Concurrency (optimistic locking via `version`) | `infrastructure/repositories/postgres_obligation_repository.py` |

HTTP handlers translate between HTTP requests, use cases, and DTOs. The domain enforces business rules.

## API

| Method | Route | Description |
|--------|------|-------------|
| `GET` | `/health` | healthcheck |
| `GET` | `/dashboard` | KPIs for total, by status, overdue, and upcoming obligations |
| `GET` | `/obligations?status=` | List with an optional status filter |
| `POST` | `/obligations` | Create |
| `GET` | `/obligations/{id}` | Details, audit history, valid transitions, and `can_submit` |
| `PUT` | `/obligations/{id}` | Update (requires `version`) |
| `DELETE` | `/obligations/{id}` | soft delete |
| `PATCH` | `/obligations/{id}/status` | Change status (requires `version`) |
| `POST` | `/obligations/{id}/documents` | Attach a mock document |

All errors use `{"error": {"code": "...", "message": "..."}}`. Codes include `not_found` (404), `conflict` (409), `invalid_transition` / `document_required` / `invalid_company_tax_id` / `validation_error` (422). OpenAPI documentation is available at `/docs`.

## Tests

Run each block in a separate terminal from the repository root after installing the dependencies under [How to run](#how-to-run).

```bash
# Backend (domain unit tests and HTTP integration tests with in-memory SQLite)
cd backend
.venv/bin/python -m pytest
```

```bash
# Frontend (Vitest + Testing Library)
cd frontend
npm test
```

Backend tests use in-memory SQLite with `StaticPool`.

## Out of scope

- Authentication, roles, and multi-tenancy.
- Continuous integration and production infrastructure beyond the demo.
- Actual document uploads (the app uses mock attachments).
- Pagination, search, and reminders.
- Alembic migrations (the backend uses `create_all()` on startup).
- Exhaustive test coverage (tests focus on key behaviors).

See [DECISIONS.md](DECISIONS.md) for architecture and trade-offs.

## Planned improvements

- CI with GitHub Actions (pytest + vitest + lint).
- Pagination and additional filters, including obligation type.
- Basic authentication with API keys or sessions.
- Delete confirmation and consistent localization of UI error messages.

## Decisions

- [Technical decisions](DECISIONS.md) cover architecture, the API, overdue rules, concurrency, sensitive data, and AI usage.
- [Decision log](registro-decisiones.md) records the decisions and corrections made during development.

## License

This project is distributed under the MIT License.
