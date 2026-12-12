# Gather — Event Ticket Booking System

Gather is a small full-stack event discovery and ticket booking app. Customers can find events, reserve tickets, check their bookings, and cancel before an event starts. Admins can manage events and see booking activity.

The project follows the supplied Incubyte assessment brief. The assessment PDF itself was not included with the available files, so the pasted request is the requirements source used here.

## Features

- Customer registration and login with bcrypt password hashing and JWT authentication.
- Admin accounts created by a database seed script.
- Event search and category filtering.
- Admin event creation, editing, deletion, and seat additions.
- Ticket booking and cancellation with PostgreSQL transactions and row locks to prevent overselling.
- Responsive home, discovery, event details, booking history, and admin pages.
- Backend API tests with Jest and Supertest, plus a React Testing Library page test.

## Technologies

- Frontend: React, Vite, JavaScript, React Router, Axios, Tailwind CSS, and custom responsive CSS.
- Backend: Node.js, Express, PostgreSQL, `pg`, bcrypt, and JSON Web Tokens.
- Tests: Jest, Supertest, and React Testing Library.

## Folder structure

```text
backend/
  config/          PostgreSQL connection pool
  controllers/     Authentication, event, and booking logic
  database/        PostgreSQL schema
  middleware/      Authentication, role checks, and error handling
  routes/          API route definitions
  tests/           Jest and Supertest API tests
  app.js           Express app, exported for tests
  server.js        Database check and HTTP server startup
  seedAdmin.js     Create or update an admin account
  .env.example     Local environment variable template
frontend/
  src/
    components/    Navigation, event cards, and route guards
    context/       Login session state
    pages/         Home, events, auth, bookings, and admin pages
    services/      Axios API client
    App.jsx
    main.jsx
  index.html
prompts/
  assessment-request.txt  Original user requirements supplied for the project
```

## PostgreSQL setup

Install PostgreSQL and make sure its service is running. Create an application database and a separate test database:

```sql
CREATE DATABASE event_ticket_booking;
CREATE DATABASE event_ticket_booking_test;
```

Apply the schema to both databases. Run these commands from the project root (replace `postgres` with your database user if needed):

```powershell
psql -U postgres -d event_ticket_booking -f backend/database/schema.sql
psql -U postgres -d event_ticket_booking_test -f backend/database/schema.sql
```

The schema creates `users`, `events`, and `bookings`, with primary keys, foreign keys, unique constraints, indexes, and validation checks.

## Backend setup

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` and set `DATABASE_URL`, a long random `JWT_SECRET`, and the admin name, email, and password. `TEST_DATABASE_URL` must point to the separate test database. The example values are placeholders.

Create the admin user, then start the API:

```powershell
npm run seed:admin
npm run dev
```

The API listens on `http://localhost:4000`. Check `http://localhost:4000/api/health` for a health response.

## Frontend setup

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The frontend uses `http://localhost:4000/api` by default. To change it, create `frontend/.env` with `VITE_API_URL=http://your-api-host/api`.

## Tests and production build

The backend tests use `TEST_DATABASE_URL` and clear the tables in that database before each test. Use a dedicated test database only.

```powershell
cd backend
npm test
```

The frontend test uses Jest and React Testing Library:

```powershell
cd frontend
npm test
npm run build
```

See [test-report.md](test-report.md) for the results from this implementation run.

## API endpoints

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register a customer |
| POST | `/api/auth/login` | Public | Log in and receive a JWT |
| GET | `/api/auth/me` | Logged in | Return the current user |
| POST | `/api/auth/logout` | Logged in | Confirm logout; the client clears the stateless JWT |
| GET | `/api/events` | Public | List upcoming events; admins may pass `includePast=true` |
| GET | `/api/events/search?q=&category=` | Public | Search upcoming events |
| GET | `/api/events/:id` | Public | Get event details |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event with no bookings |
| POST | `/api/events/:id/add-seats` | Admin | Add seats with `{ "seats": 10 }` |
| POST | `/api/events/:id/book` | Logged in | Book tickets with `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | Logged in | List the current user's bookings |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancel before the event starts |
| GET | `/api/bookings` | Admin | List booking details for the dashboard |

Protected endpoints expect `Authorization: Bearer <token>`. Event create/update bodies use `event_code`, `name`, `description`, `venue`, `category`, `event_date`, `ticket_price`, and `total_seats`.

## Screenshots

### Home

![Gather home page](<screenshots/Screenshot 2026-12-12 195104.png>)

![Event categories and featured events](<screenshots/Screenshot 2026-12-12 195130.png>)

### Events

![Event search and listing](<screenshots/Screenshot 2026-12-12 194845.png>)

### Authentication

![Customer login](<screenshots/Screenshot 2026-12-12 194743.png>)

![Customer registration](<screenshots/Screenshot 2026-12-12 194637.png>)

### Admin

![Admin dashboard](<screenshots/Screenshot 2026-12-12 194936.png>)

## My AI Usage

I used ChatGPT with Codex to plan the project structure, draft the backend API tests, implement authentication, event and booking APIs, build the React pages and styling, and prepare the setup documentation. I also used it to investigate build and environment issues while verifying the work.

AI assistance sped up the initial scaffolding and let me work across the frontend and backend in one development flow. The generated code still needed to be checked against the assessment requirements and verified with real PostgreSQL integration tests, a React Testing Library test, and a production build. I am using those results to guide my review, and I need to be able to explain the authentication, seat-locking transactions, and cancellation rules myself.

The original assessment prompt is preserved in `prompts/assessment-request.txt`. The complete, unedited AI conversation exports must also be added to `prompts/` before submission; the prompt file alone is not a complete conversation history.
# event-ticket-booking-system
