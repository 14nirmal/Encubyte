# Test Suite Execution Report

**Date:** 2026-12-13  
**Project:** TicketCraft — Event Ticket Booking System  

---

## Summary

| Layer | Runner | Test Files | Passed | Failed | Skipped |
| :--- | :--- | :---: | :---: | :---: | :---: |
| Backend API & Services | Vitest + Supertest (SQLite test DB) | 3 | 30 | 0 | 0 |
| Frontend React SPA | Vitest + React Testing Library | 1 | 5 | 0 | 0 |
| **Total** | **Vitest** | **4** | **35** | **0** | **0** |

---

## Backend Test Results & V8 Coverage

Command run in `backend/`:

```bash
npm run test:coverage
```

- **Test Files:** `3 passed (3)` (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`)
- **Tests:** `30 passed (30)`
- **Total Duration:** `40.36s`

### Coverage Summary (V8)

| File | % Stmts | % Branch | % Funcs | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| **All files** | **94.39** | **76.80** | **100.00** | **94.39** |
| `src/app.ts` | 88.23 | 100.00 | 100.00 | 88.23 |
| `src/config/env.ts` | 100.00 | 0.00 | 100.00 | 100.00 |
| `src/controllers/auth.controller.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/controllers/booking.controller.ts` | 94.28 | 75.00 | 100.00 | 94.28 |
| `src/controllers/event.controller.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/db/prisma.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/errors/AppError.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/middleware/auth.ts` | 91.89 | 88.88 | 100.00 | 91.89 |
| `src/middleware/errorHandler.ts` | 85.00 | 66.66 | 100.00 | 85.00 |
| `src/routes/auth.routes.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/routes/booking.routes.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/routes/event.routes.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/services/auth.service.ts` | 96.72 | 83.33 | 100.00 | 96.72 |
| `src/services/booking.service.ts` | 87.62 | 72.72 | 100.00 | 87.62 |
| `src/services/event.service.ts` | 97.02 | 74.35 | 100.00 | 97.02 |
| `src/utils/asyncHandler.ts` | 100.00 | 100.00 | 100.00 | 100.00 |
| `src/utils/validation.ts` | 100.00 | 100.00 | 100.00 | 100.00 |

### Verified Backend Scenarios

- **Auth (`tests/auth.test.ts` — 9 tests):** Registration with bcrypt password hashing, duplicate email rejection (`409`), validation errors (`400`), privilege-escalation prevention (`role: 'USER'` enforced), login JWT issuance & verification, invalid credentials rejection (`401`), missing/malformed token rejection (`401`), and `/api/auth/me` retrieval.
- **Events (`tests/events.test.ts` — 10 tests):** Admin-only create/update/delete (`403` for non-Admin), unique `eventCode` enforcement on both create and update (`409`), negative price/seat rejection (`400`), upcoming-only chronological listing, and multi-criteria search (`name`, `venue`, `category`, `startDate`/`endDate`, `minPrice`/`maxPrice`).
- **Bookings (`tests/bookings.test.ts` — 11 tests):** Ticket booking with seat decrement and historical `totalPrice` snapshotting, rejection of non-integer/zero/negative/excess ticket requests without altering seats, past-event booking rejection, concurrency race-condition protection (`201` + `400` with zero oversell), Admin-only `add-seats`, user-scoped `/api/bookings/me`, owner-only cancellation restoring seats, double-cancellation rejection, and post-start cancellation rejection.

---

## Frontend Test Results

Command run in `frontend/`:

```bash
npm test
```

- **Test Files:** `1 passed (1)` (`tests/App.test.tsx`)
- **Tests:** `5 passed (5)`
- **Total Duration:** `19.06s`

### Verified Frontend Scenarios

- **AuthPage:** Toggles cleanly between Sign In and Create Account registration views.
- **EventCard:** Enables booking button for upcoming events with seats; disables booking button when `seatsAvailable === 0` (Sold Out) or when `dateTime` has passed (Event Started).
- **MyBookingsPage:** Renders "Cancel Booking" button strictly for `confirmed` bookings whose event has not yet started (hiding it for `cancelled` or already-started events).
