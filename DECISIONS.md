# Technical decisions

This document summarizes the architecture and trade-offs for technical review. The [decision log](registro-decisiones.md) records each decision in chronological order.

## Architecture

### Backend layers

```
interfaces/http  →  application/use_cases  →  domain
                         ↓
                  infrastructure/repositories  →  Postgres
```

- **Domain** (`domain/`) contains entities, value objects, and pure services for state transitions, overdue calculation, and masking. It has no FastAPI or SQLAlchemy imports.
- **Application** (`application/`) has one use case per operation. Repository ports are Python protocols.
- **Infrastructure** (`infrastructure/`) contains ORM models and PostgreSQL repositories. Repository updates enforce optimistic locking.
- **Interfaces** (`interfaces/http/`) contains routes, Pydantic schemas, mappers, and the error model. Business rules live in the domain.

A generic service layer with separate controllers and a unit of work would add layers with little benefit for this scope.

### Frontend features

- Server Components read data for the dashboard and detail pages.
- Server Actions handle creation, editing, status changes, and deletion.
- The client in `features/obligations/api.ts` calls the HTTP API. Domain rules remain in the backend.
- The backend supplies `valid_transitions` and `can_submit`. The frontend uses those values to render and disable controls.

A small local dictionary meets the localization needs without a dependency such as next-intl (decision 016).

### Out of scope

- Authentication and roles.
- CI/CD and production infrastructure beyond the hosted demo.
- Real file uploads. Attachments use `filename` and `mock_url`.
- Pagination, search, and email reminders.
- Formal migrations with Alembic. Startup calls `create_all()`.
- Separate HTTP controllers.

## API contract

OpenAPI documentation is available at `/docs`.

| Method | Route | Key request fields | Response |
|--------|-------|--------------------|----------|
| `GET` | `/dashboard` | — | KPIs |
| `GET` | `/obligations?status=` | — | List with masked tax IDs |
| `POST` | `/obligations` | `type`, `title`, `owner`, `due_date`, `company_tax_id` | Obligation details |
| `GET` | `/obligations/{id}` | — | Details with audit history, `valid_transitions`, and `can_submit` |
| `PUT` | `/obligations/{id}` | Updated fields and `version` | Obligation details |
| `DELETE` | `/obligations/{id}` | — | 204 |
| `PATCH` | `/obligations/{id}/status` | `status` and `version` | Obligation details |
| `POST` | `/obligations/{id}/documents` | `filename`, `mock_url` | Document |

All routes return errors in the format `{"error": {"code": "...", "message": "..."}}`.

| Code | HTTP status |
|------|-------------|
| `not_found` | 404 |
| `conflict` | 409 |
| `invalid_transition` | 422 |
| `document_required` | 422 |
| `invalid_company_tax_id` | 422 |
| `validation_error` | 422 |

## Overdue calculation

- `domain/services/overdue.py` marks an obligation overdue when `due_date < today` and its status is neither `submitted` nor `done`.
- List and detail views compute the overdue flag when reading the obligation.
- The upcoming KPI covers a seven-day window and excludes overdue and terminal obligations (decision 010).

## Concurrency

- Optimistic locking uses the `version` field.
- The repository increments `version` in one `UPDATE ... WHERE version = expected`. If `rowcount == 0`, it raises `ConcurrencyConflictError`, which maps to HTTP 409.
- The client sends the expected `version` in the body of `PUT` and `PATCH /status`.
- An `If-Match` header follows the REST convention more closely but would add frontend complexity for this scope.

## Sensitive data (`companyTaxId`)

- The database stores the full value.
- API reads expose only `company_tax_id_masked` (`••••6789`).
- `change_status` logs the obligation ID and the statuses. An integration test verifies that logs omit the tax ID.
- Soft deletion sets `deleted_at` and clears `company_tax_id` in the same update (decision 023).
- Users must re-enter the full tax ID when editing. The form displays the masked value for reference (decision 021).

## AI usage (Cursor)

I used AI for scaffolding, tests, and implementation and reviewed its output before accepting it. Here are four corrections I made.

1. **Tax ID editing.** The form would have sent the masked value when the field was blank, overwriting the stored tax ID. I removed that fallback and required the full value on edits.
2. **Duplicate version increments.** The generated `ChangeStatusUseCase` and repository both incremented `version`. I removed the increment from the use case so the repository owns the atomic update.
3. **Deletion and audit history.** The assistant suggested hard deletion to align with the ER diagram. I chose soft deletion with tax ID anonymization to preserve audit history and remove sensitive data from deleted rows.
4. **The `_latest_created` route helper.** The helper looked up the most recently created row for the response. I replaced it with the obligation already returned by the creation use case.

See the [decision log](registro-decisiones.md) for the full record.
