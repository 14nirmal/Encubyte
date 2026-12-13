# TicketCraft — Event Ticket Booking System (TDD Kata)

A full-stack Event Ticket Booking System built with **strict Test-Driven Development (Red-Green-Refactor)**, **Clean Architecture (SOLID)**, and **AI-augmented software craftsmanship**.

---

## Key Features & Business Rules

### Backend REST API (Node.js, TypeScript, Express, Prisma + SQLite)
- **Token-Based Authentication (JWT + bcrypt):**
  - `POST /api/auth/register` — Registers standard `USER` accounts (ignores client-supplied roles to prevent privilege escalation) with hashed passwords.
  - `POST /api/auth/login` — Authenticates credentials and issues a signed JWT.
  - `GET /api/auth/me` — Returns the authenticated user's profile.
- **Events Management (Protected):**
  - `POST /api/events` *(Admin only)* — Creates a new event with unique `eventCode` enforcement (`409 Conflict` on duplicates).
  - `GET /api/events` — Lists all upcoming events chronologically (`dateTime > now`).
  - `GET /api/events/search` — Filters upcoming events by `name`, `venue`, `category`, date range (`startDate`, `endDate`), and price range (`minPrice`, `maxPrice`).
  - `PUT /api/events/:id` *(Admin only)* — Updates event details while protecting `eventCode` uniqueness across events.
  - `DELETE /api/events/:id` *(Admin only)* — Deletes an event.
- **Bookings & Seat Inventory (Protected):**
  - `POST /api/events/:id/book` — Books `{ "tickets": N }` inside an atomic database transaction:
    - Enforces whole-number ticket count (`>= 1`) and sufficient `seatsAvailable`.
    - Rejects past/already-started events without mutating seat inventory.
    - Uses conditional atomic seat decrement to prevent overselling under concurrent requests.
    - Snapshots `totalPrice = ticketPrice * tickets` at booking time, records `bookedAt`, and sets `status = "confirmed"`.
  - `POST /api/events/:id/add-seats` *(Admin only)* — Replenishes `{ "seats": N }` on an event.
  - `GET /api/bookings/me` — Lists the logged-in user's bookings with event metadata.
  - `POST /api/bookings/:id/cancel` — Cancels a booking inside an atomic transaction:
    - Allowed only for the booking owner (`403` otherwise) and only before the event starts.
    - Marks `status = "cancelled"` and restores booked tickets back to `seatsAvailable`.
    - Prevents double-cancellation (`400` on repeat attempts).

### Frontend SPA (React, TypeScript, Vite, Tailwind CSS)
- **Sign In / Create Account** forms with quick demo credential fillers.
- **Upcoming Events Dashboard** with multi-criteria search & filter bar (`name`, `venue`, `category`, date range, price range).
- **Interactive Booking Modal** with live total price calculation and automatic **disabled button states** when an event is sold out or already started.
- **My Bookings & Digital Ticket Pass** view with status badges, printable booking passes (`View Pass`), and owner cancellation controls restricted to confirmed upcoming events.
- **Admin Studio** (visible only to `ADMIN` users) with inventory KPI summary cards (`Total Events`, `Open Seats`, `Sold Out`) and controls to create, edit, delete events, and add seats.

### Developer Experience & CI
- **Interactive OpenAPI / Swagger UI:** Available at `http://localhost:4000/api/docs` (raw schema at `/api/docs.json`).
- **Automated CI Pipeline:** Configured in [.github/workflows/ci.yml](./.github/workflows/ci.yml) to verify backend builds, Vitest + V8 coverage, frontend component tests, and Vite production bundling on every push and pull request.

---

## Architecture

The backend follows a layered, SOLID-aligned separation of concerns:

```text
backend/
├── prisma/schema.prisma       # Persistent SQLite schema (User, Event, Booking)
├── src/
│   ├── config/env.ts          # Environment configuration
│   ├── db/                    # Prisma client singleton & idempotent seed script
│   ├── errors/AppError.ts     # Domain error abstraction with HTTP status codes
│   ├── middleware/            # JWT authentication, Admin role guard, global errorHandler
│   ├── routes/                # Express route definitions
│   ├── controllers/           # Zod request validation & HTTP response mapping
│   ├── services/              # Business logic & Prisma transactions
│   ├── utils/                 # asyncHandler & shared Zod validators
│   ├── app.ts                 # Express application wiring
│   └── server.ts              # HTTP entrypoint
└── tests/                     # Vitest + Supertest integration & concurrency tests
```

### Atomic Booking & Cancellation Flow

```mermaid
sequenceDiagram
    actor User
    participant API as Express Controller
    participant Service as BookingService
    participant DB as SQLite via Prisma

    User->>API: POST /api/events/:id/book { tickets }
    API->>API: Verify JWT + Zod whole-number validation
    API->>Service: bookTickets(userId, eventId, tickets)
    Service->>DB: BEGIN TRANSACTION
    Service->>DB: Fetch Event (check exists & dateTime > now)
    Service->>DB: UPDATE Event SET seatsAvailable -= tickets WHERE id=:id AND seatsAvailable >= tickets
    alt Insufficient seats
        DB-->>Service: count = 0
        Service-->>API: 400 Insufficient seats available
    else Seats reserved
        Service->>DB: INSERT Booking (totalPrice = ticketPrice * tickets, status = confirmed)
        DB-->>Service: COMMIT & return Booking
        Service-->>API: 201 Created
    end
```

### Key Design Decisions
1. **Concurrency-Safe Seat Reservations:** Instead of reading `seatsAvailable` and computing `seatsAvailable - tickets` in application memory, `BookingService.bookTickets` performs an atomic conditional `updateMany` (`seatsAvailable >= tickets`) inside a Prisma transaction. Concurrent requests for the last seats cannot oversell.
2. **Immutable Historical Pricing:** `totalPrice` is calculated and persisted on the `Booking` record at purchase time, ensuring later admin price updates never retroactively change existing receipts.
3. **Privilege-Escalation Guard:** Public `POST /api/auth/register` always assigns `role: "USER"` regardless of any `role` field in the request body.
4. **Atomic Cancellation Guard:** `BookingService.cancelBooking` verifies ownership and event start time, then flips `status` from `confirmed` to `cancelled` using a conditional `updateMany` inside a transaction before incrementing seats—preventing duplicate seat restoration under concurrent cancel clicks.

---

## Local Setup & Running Instructions

### Prerequisites
- **Node.js** v20+ (tested on Node v24.14.1)
- **npm** v10+

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

The backend API will run at `http://localhost:4000`.

#### Seeded Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **User** | `craftsperson@ticketcraft.dev` | `User123!` |
| **Admin** | `admin@ticketcraft.dev` | `Admin123!` |

### 2. Frontend Setup

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

The React SPA will run at `http://localhost:5173` (with `/api` automatically proxied to `http://localhost:4000`).

---

## Running Tests & Test Report

### Backend Tests + V8 Coverage
```bash
cd backend
npm run test:coverage
```

### Frontend Component Tests
```bash
cd frontend
npm test
```

Full results and V8 coverage metrics are documented in [TEST_REPORT.md](./TEST_REPORT.md) (**33/33 backend tests passing at 96.33% statement coverage**, **7/7 frontend tests passing**).

---

## Screenshots

### 1. Authentication (Login & Registration)
![Login Page](./docs/screenshots/01-auth-login.png)

### 2. Upcoming Events Dashboard & Search Filters
![Events Dashboard](./docs/screenshots/02-events-dashboard.png)

### 3. Ticket Reservation Modal
![Booking Modal](./docs/screenshots/03-book-modal.png)

### 4. My Bookings & Cancellation
![My Bookings](./docs/screenshots/04-my-bookings.png)

### 5. Admin Studio (Manage Events & Seats)
![Admin Studio](./docs/screenshots/05-admin-studio.png)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini 4 Hydrogen)** — Used as an AI pair-programming assistant throughout planning, TDD implementation, refactoring, and documentation.

### How I Used AI
- **Architecture & Planning:** Collaborated with Antigravity to map the kata's business rules into a layered Express + Prisma + React architecture and break the work into Red-Green-Refactor slices.
- **TDD Scaffolding & Implementation:** Used AI to draft initial project boilerplate, write failing Vitest/Supertest integration tests (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`), and implement the service/controller layers to make tests green.
- **Concurrency & Refactoring:** Leveraged AI to design atomic Prisma transactions (`updateMany` preconditions) preventing ticket overselling and double cancellations, and to extract shared helpers (`asyncHandler`, `positiveWholeNumber`, `findEventOrFail`).
- **Frontend UI & Verification:** Used AI to build the responsive Tailwind CSS + React SPA (`AuthPage`, `EventCard`, `BookModal`, `MyBookingsPage`, `AdminPanel`), fix Vitest `hookTimeout` issues via `globalSetup`, and verify all rendered views via automated browser screenshots.

### Reflection on Impact
Using AI inside a strict **Red-Green-Refactor** workflow dramatically increased delivery speed without sacrificing correctness or design discipline. Writing tests first forced clear API contracts and edge-case thinking (decimal ticket counts, past events, historical price snapshotting, concurrent bookings, and double-cancel guards) before implementation. Every AI-generated change was verified against the automated test suite, TypeScript compiler, and live UI, and raw session logs are preserved in `prompts/`.
