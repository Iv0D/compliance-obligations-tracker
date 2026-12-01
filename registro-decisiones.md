# Decision log

This log records decisions, deviations from the plan, and corrections during development. [Technical decisions](DECISIONS.md) summarizes the architecture and trade-offs.

## How to read each entry

| Field | Meaning |
|-------|---------|
| **Type** | Decision, plan deviation, or assistant correction |
| **Context** | What prompted the choice |
| **Decision** | What the user chose |
| **Reason** | Why the user made the choice, when stated |
| **Impact** | Affected tasks, files, or implementation approach |

## Decisions

### 001 — Simple four-layer architecture

- **Date** 2026-07-08
- **Type** Decision
- **Context** The user asked whether the proposed architecture was simple enough.
- **Decision** Keep Clean Architecture lightweight with `domain`, `application`, `infrastructure`, and `interfaces/http`. Omit separate controllers, a unit of work, and frontend hooks at this stage.
- **Reason** The architecture fits the small scope and is easy to explain in a review.
- **Impact** Set the repository structure and keep `chore` commits separate from `feat` commits.

### 002 — Structure before implementation

- **Date** 2026-07-08
- **Type** Decision
- **Context** After defining the structure, the user requested a minimal MVP scaffold.
- **Decision** Create only folders and empty files. Defer business logic and functional configuration.
- **Reason** Separate scaffolding from implementation and proceed incrementally.
- **Impact** The initial `.py` and `.tsx` files were empty. Only `README.md` and `.gitignore` had content.

### 003 — Break implementation into small tasks

- **Date** 2026-07-08
- **Type** Decision
- **Context** The user shared the take-home assignment PDF and asked for an incremental plan.
- **Decision** Plan 22 tasks across eight phases and map each task to a focused `chore`, `feat`, `test`, or `docs` commit. Wait for agreement on the plan before coding.
- **Reason** Make the development history easy to review and follow the project's commit convention.
- **Impact** The implementation order and task list were established in the session.

### 004 — PostgreSQL and Docker Compose

- **Date** 2026-07-08
- **Type** Decision
- **Context** The database engine needed to be selected before implementing tasks 2 and 9.
- **Decision** Use PostgreSQL with Docker Compose.
- **Reason** The assignment recommends PostgreSQL, which also supports a credible demonstration of concurrency and optimistic locking.
- **Impact** Tasks 2 and 9 use PostgreSQL for persistence setup and repository locking.

### 005 — Start with the domain

- **Date** 2026-07-08
- **Type** Plan deviation
- **Context** The original sequence put foundations and backend scaffolding before domain implementation.
- **Decision** Start at phase 2 with domain tasks 3–7. Return to scaffolding tasks 0–2 before connecting HTTP.
- **Reason** The domain carries substantial weight in the rubric, with 25% for architecture, 15% for integrity, and 10% for overdue behavior.
- **Impact** Implement the domain in pure Python so it can be tested without FastAPI or a running database. Defer the scaffolding tasks.

### 006 — Automatic decision log

- **Date** 2026-07-08
- **Type** Decision
- **Context** The user asked for a dedicated log before domain implementation.
- **Decision** Create this decision log and update it as the user makes decisions.
- **Reason** Preserve the reasoning behind original choices and corrections.
- **Impact** The assistant adds numbered entries as decisions arise.

### 007 — Align the project with the Excalidraw diagrams

- **Date** 2026-07-09
- **Type** Decision
- **Context** The user shared architecture, state machine, and ER diagrams and asked to review the project against them in stages.
- **Decision** Use layered architecture with a lightweight domain model, repositories, a service layer, a state machine, DTOs, optimistic locking, and an audit trail. Use `obligations`, `documents`, and `audit_events` as the three tables.
- **Reason** Keep the implementation consistent with the design presented in the technical review.
- **Impact** The README now describes the three-table model and layer flow. This decision informed decision 008.

### 008 — Separate document entity and table

- **Date** 2026-07-09
- **Type** Decision
- **Context** The diagrams use a documents table, while the scaffold assumed a string `document_ref` on `Obligation`.
- **Decision** Use the separate table with `id`, `obligation_id`, `filename`, `mock_url`, and `created_at`. Mock the upload and query the repository for at least one attachment when enforcing the document requirement.
- **Reason** The model matches the diagrams and supports multiple documents with metadata.
- **Impact** Add the document entity, repository port, attach use case, ORM model, and frontend attachment flow. Expose `POST /obligations/{id}/documents` and drop the proposed `document_ref` field.

### 009 — Obligations due today are still on time

- **Date** 2026-07-09
- **Type** Decision
- **Context** The user needed to decide whether today's due date counts as overdue.
- **Decision** Apply `is_overdue = due_date < today AND status NOT IN (submitted, done)`.
- **Reason** An obligation remains on time throughout its due date.
- **Impact** Affects `domain/services/overdue.py`, domain tests, dashboard KPIs, and list highlighting.

### 010 — Seven-day window for the upcoming KPI

- **Date** 2026-07-09
- **Type** Decision
- **Context** The dashboard requires a count of upcoming obligations but leaves the window undefined.
- **Decision** Count due dates from today through seven days from today, inclusive, excluding overdue, submitted, and completed obligations.
- **Reason** A short window is easy to explain and fits typical compliance reminders.
- **Impact** Affects the dashboard use case, endpoint, and frontend KPI.

### 011 — Reject same-status transitions with HTTP 422

- **Date** 2026-07-09
- **Type** Decision
- **Context** A duplicate click or stale request can request the obligation's current status.
- **Decision** Return HTTP 422 without writing state or an audit event.
- **Reason** The state machine defines valid transitions, and the UI uses the backend's `valid_transitions` to present actions. This keeps audit history meaningful.
- **Impact** Affects the state machine, status-change use case, HTTP errors, and transition controls.

### 012 — Repair the local Python environment

- **Date** 2026-07-09
- **Type** Decision
- **Context** Homebrew Python 3.14 could not import `pyexpat`, which blocked pip and pytest.
- **Decision** Reinstall Homebrew's expat and Python 3.14, use a local virtual environment at `backend/.venv`, and apply the dynamic-library path workaround for that machine.
- **Reason** Restore a reproducible test runner without adding uv or Docker for this step.
- **Impact** Affected `backend/pyproject.toml`, the domain tests, and the original README test instructions.

### 013 — Request-scoped sessions and a version in the JSON body

- **Date** 2026-07-12
- **Type** Decision
- **Context** The HTTP layer needed transaction boundaries and a way to receive the expected version for optimistic locking.
- **Decision** Use one SQLAlchemy session per request. The `get_session` dependency commits on success and rolls back on exceptions. Send the expected `version` in the JSON for `PUT /obligations/{id}` and `PATCH /obligations/{id}/status`.
- **Reason** Keep the contract explicit and avoid requiring the frontend to use an `If-Match` header.
- **Impact** Affects HTTP dependencies, obligation routes, and request schemas.

### 014 — Consistent HTTP error responses

- **Date** 2026-07-12
- **Type** Decision
- **Context** The assignment requires consistent 404, 409, and 422 errors. FastAPI and Pydantic generate a different validation format by default.
- **Decision** Return `{"error": {"code": "...", "message": "..."}}`. Map `not_found` to 404, `conflict` to 409, and `invalid_transition`, `document_required`, `invalid_company_tax_id`, and `validation_error` to 422. Normalize `RequestValidationError` as well.
- **Reason** One contract makes errors easier for the frontend to consume and for tests to assert.
- **Impact** Affects `interfaces/http/errors/http_errors.py` and the `ErrorResponse` schema.

### 015 — Soft deletion

- **Date** 2026-07-12
- **Type** Decision
- **Context** The CRUD flow needed a deletion policy.
- **Decision** Set nullable `deleted_at` on deletion. Exclude deleted rows from the list and dashboard, return 404 for deleted detail records, and retain audit history.
- **Reason** Preserve compliance history and traceability.
- **Impact** Affects the obligation entity, ORM model, repository filters, delete use case, and `DELETE` route.

### 016 — Local dictionaries for localization

- **Date** 2026-07-12
- **Type** Decision
- **Context** The stack calls for English and Spanish localization with minimal overhead.
- **Decision** Use a small local dictionary with a React provider for `es` and `en`.
- **Reason** Meet the localization requirement and keep the bundle small.
- **Impact** Affects the frontend provider, translations, and language selector.

### 017 — Integration tests with in-memory SQLite

- **Date** 2026-07-12
- **Type** Decision
- **Context** Task 12 needed a backend integration-test database.
- **Decision** Use in-memory SQLite with a shared `StaticPool` connection and override the session dependency.
- **Reason** Keep tests fast and reproducible without Docker. PostgreSQL serves as the regular database.
- **Impact** Affects `backend/tests/integration/` and the app and session fixtures.

### 018 — Simple mock attachment form

- **Date** 2026-07-12
- **Type** Decision
- **Context** The assignment permits mock attachments.
- **Decision** Use a simple button and form to create an attachment with `filename` and `mock_url`.
- **Reason** Demonstrate the document requirement with minimal upload mechanics.
- **Impact** Affects the frontend detail action and the existing `POST /obligations/{id}/documents` route.

### 019 — Minimal logging with tax ID redaction

- **Date** 2026-07-12
- **Type** Decision
- **Context** Task 11 requires logs to omit `companyTaxId`.
- **Decision** Apply the `redact_tax_id` helper to status-change logs. API responses and logs omit the unmasked tax ID.
- **Reason** Protect sensitive data without adding complex logging infrastructure.
- **Impact** Affects backend logging configuration and the application or HTTP logging calls.

### 020 — Dashboard filtering by status

- **Date** 2026-07-12
- **Type** Decision
- **Context** The backend already supported `status`. The user considered adding `type` and an overdue-only toggle.
- **Decision** Keep the status filter as the initial filter.
- **Reason** Limit the scope and the number of behaviors to cover with tests. Add filters later if time permits.
- **Impact** Affects the frontend filter control and the existing `GET /obligations?status=` endpoint.

### 021 — Require the full tax ID when editing

- **Date** 2026-07-12
- **Type** Decision
- **Context** The backend replaces `company_tax_id` on `PUT`. The form only receives the masked value, which would corrupt the stored ID if sent back.
- **Decision** Require the user to re-enter the full value on edit. Keep the backend contract and show the masked value for reference.
- **Reason** Protect the stored value with a small frontend change.
- **Impact** Affects `form.tsx` and the obligation edit page.

### 022 — Frontend tests with Vitest and Testing Library

- **Date** 2026-07-12
- **Type** Decision
- **Context** Task 20 required a frontend flow test, and the project had no test framework.
- **Decision** Use Vitest and Testing Library with jsdom. Cover successful form submission and display of a Server Action error.
- **Reason** Run the tests quickly and independently of a running backend.
- **Impact** Affects `vitest.config.ts`, `vitest.setup.ts`, `form.test.tsx`, and the `test` package script.

### 023 — Clear the tax ID on soft deletion

- **Date** 2026-07-13
- **Type** Decision
- **Context** Decision 015 preserves the row, which originally left sensitive `company_tax_id` data in place.
- **Decision** Set `company_tax_id` to an empty string in the same update that sets `deleted_at`. Keep the audit trail.
- **Reason** Preserve traceability and remove the sensitive data with a small change. Reads exclude deleted rows, so the empty value never becomes a domain value object.
- **Impact** Affects the repository's `soft_delete` method and `test_soft_delete_anonymizes_tax_id`.

## Assistant corrections

### C01 — Masked tax ID on edit

- **Context** The edit form sent `company_tax_id_masked` when the field was empty.
- **Correction** Require the full tax ID on edit and display the masked value for reference (decision 021).

### C02 — Duplicate version increments in ChangeStatusUseCase

- **Context** Both the use case and the repository incremented `version`.
- **Correction** Let the repository increment the version atomically in the `UPDATE`.

### C03 — The `_latest_created` helper in POST routes

- **Context** The route queried the latest row by `created_at` after creation to build the response.
- **Correction** Use the object that `CreateObligationUseCase` already returns.

## Template for new entries

```md
### NNN — Short title

- **Date** YYYY-MM-DD
- **Type** Decision | Plan deviation | Assistant correction
- **Context** …
- **Decision** …
- **Reason** … (if applicable)
- **Correction** … (if the user corrected the assistant)
- **Impact** …
```
