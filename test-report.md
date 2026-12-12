# Test Report

**Project:** Gather — Event Ticket Booking System  
**Run date:** 2026-12-12  
**Status:** Passed

## Results

| Area | Command | Result |
| --- | --- | --- |
| Backend API integration | `npm.cmd test` from `backend/` | 1 Jest suite passed; 10 tests passed |
| Frontend component test | `npm.cmd test` from `frontend/` | 1 Jest suite passed; 1 test passed |
| Frontend production build | `npm.cmd run build` from `frontend/` | Vite build passed; 104 modules transformed |

## Backend coverage

The API tests exercised customer registration and login, duplicate email rejection, invalid credentials, admin event creation and customer permission denial, duplicate event codes, event search, ticket booking and seat updates, invalid ticket counts, insufficient seats, past-event booking rejection, booking ownership, duplicate cancellation, seat restoration, and concurrent bookings without overselling.

The backend suite ran against an isolated PostgreSQL 15 test database. The temporary test cluster was stopped and removed after the run. The test suite truncates its configured test database before each test, so `TEST_DATABASE_URL` must always point to a dedicated test database.

## Frontend coverage

The React Testing Library test verified that the Home page renders an upcoming event returned by the API client.

## Build result

Vite produced the frontend production bundle successfully. The build output included a 40.14 kB CSS bundle and a 263.40 kB JavaScript bundle before gzip compression.

## Scope

This report records the automated checks run during implementation. It does not claim a separate manual end-to-end browser test of the fully configured local app.
