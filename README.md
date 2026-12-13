# MOMENTS — Event Ticket Booking System

A full-stack event discovery and ticket booking platform for browsing upcoming events, reserving seats, managing tickets, maintaining account information, and administering event inventory.

## Table of Contents

- [Project Overview](#project-overview)
- [Live Demo](#live-demo)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Database Design](#database-design)
- [Authentication & Authorization](#authentication--authorization)
- [Testing & Code Quality](#testing--code-quality)
- [Key Engineering Decisions](#key-engineering-decisions)
- [Screenshots / Demo](#screenshots--demo)
- [Challenges & Solutions](#challenges--solutions)
- [Future Improvements](#future-improvements)
- [AI Usage](#ai-usage)
- [Author](#author)

## Project Overview

MOMENTS separates public event discovery from role-specific workflows. Visitors can search and view upcoming events, while authenticated users can book seats, view paginated ticket history, cancel eligible bookings, and update their profile. Administrators can create, update, delete, and restock events.

The backend protects business operations with JWT authentication, Zod/Prisma validation, role middleware, database transactions, and deterministic API responses. PostgreSQL stores users, events, event photos, bookings, and revoked JWT hashes.

## Live Demo

   -  Frontend : https://bookonmoments.vercel.app/
   -  Backend : https://bookonmoments-api.vercel.app/

### Admin Account

> **Important:** A pre-seeded Administrator account is available in the database for testing and evaluating administrative functionalities.

### Default Administrator Credentials

| Field | Value |
|:---|:---|
| **Email** | `admin@gmail.com` |
| **Password** | `admin123` |
| **Role** | `ADMIN` |

 - #### Default User Role Newly registered accounts are automatically assigned the `USER` role.

## Key Features

### Public and User Experience

- Browse paginated upcoming events
- Search by name, venue, category, date range, and price range
- View event details and available-seat counts
- Register and log in
- Book one or more tickets
- View ticket history with booking status and totals
- Cancel a confirmed booking before the event starts
- Update profile name, email, and location details
- Receive route-level loading and unauthorized states

### Administrator Experience

- Protected admin dashboard
- Create events with code, schedule, location, price, and capacity
- Edit event details
- Delete events when no bookings exist
- Add seats to an event
- Include past events in admin event listings
- Upload, replace, and remove event photos

### Engineering and API Behavior

- Centralized API response shape
- Request pagination and input validation
- JWT logout revocation
- Protected user and admin routes
- Serializable database transactions for sensitive booking operations
- HTTP compression and rate limiting
- Responsive React interface

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, React Router 7 |
| UI | Tailwind CSS 4, React Aria Components, Motion, Lucide React, custom CSS |
| HTTP Client | Axios |
| Backend | Node.js, Express 5, TypeScript |
| Database | PostgreSQL, Prisma 7 |
| Authentication | JSON Web Tokens, bcrypt, role middleware |
| Validation | Zod |
| Testing | Jest 30, ts-jest, Supertest |
| Deployment Config | Vercel SPA rewrites for the frontend |

## System Architecture

The React client communicates with a REST API through a configured Axios instance. Express routes delegate authentication and business rules to middleware, controllers, services, and Prisma repositories. PostgreSQL is the shared persistence layer.

```mermaid
flowchart LR
    U[User or Administrator] --> C[React SPA]
    C -->|Axios /api| A[Express REST API]
    A --> M[Auth and Role Middleware]
    M --> CT[Controllers]
    CT --> S[Services and Validation]
    S --> R[Prisma Repositories]
    R --> P[(PostgreSQL)]
    A -->|JWT verification| J[(Revoked JWT Hashes)]
```

## Project Structure

```text
.
├── client/
│   ├── public/              # Static images and media
│   ├── src/
│   │   ├── auth/            # Session state and AuthContext
│   │   ├── components/      # Shared, event, layout, and UI components
│   │   ├── pages/           # Public, user, and admin pages
│   │   ├── routes/          # Route guards and navigation helpers
│   │   └── services/        # API and domain service modules
│   └── vercel.json          # SPA fallback configuration
├── server/
│   ├── prisma/
│   │   ├── migrations/      # Versioned PostgreSQL migrations
│   │   └── schema.prisma    # Database models and constraints
│   ├── src/
│   │   ├── controllers/     # HTTP request handling and responses
│   │   ├── middleware/      # Authentication and authorization
│   │   ├── routes/          # Express route definitions
│   │   └── utils/           # Shared infrastructure helpers
│   └── tests/               # Jest and Supertest suites
├── Screenshots/
├── Docs/                    # Documentation
│  
└── prompts.md               # Development prompt journal
```

## Getting Started

### Prerequisites

- Node.js and npm
- PostgreSQL database
- Two terminal sessions for local frontend and backend development

### 1. Install dependencies

```bash
cd client
npm install

cd ../server
npm install
```

### 2. Configure environment variables

Create `server/.env` using the variable names in [Environment Variables](#environment-variables), and configure `client/.env` with the API URL.

### 3. Prepare the database

From `server/`:

```bash
npx prisma migrate deploy
```

For local migration development, `npx prisma migrate dev` is also available.

### 4. Start the applications

Backend:

```bash
cd server
npm run dev
```

Frontend:

```bash
cd client
npm run dev
```

The frontend defaults to `http://localhost:3000/api`; use `VITE_API_BASE_URL` when the backend runs elsewhere.

## Environment Variables

### Backend

| Variable | Required | Description |
|---|---:|---|
| `DATABASE_URL` | Yes | PostgreSQL connection URL used by Prisma |
| `JWT_SECRET` | Yes | Secret used to sign and verify JWT access tokens |
| `PORT` | No | API listening port; defaults to `3000` |
| `HOST` | No | API bind host; defaults to `127.0.0.1` |
| `MODE` | No | Set to `development` to reuse Prisma's global client instance |

### Frontend

| Variable | Required | Description |
|---|---:|---|
| `VITE_API_BASE_URL` | No | API base URL; defaults to `http://localhost:3000/api` |

Do not commit real database URLs or signing secrets.

## API Documentation

All API routes are mounted below `/api`. Successful and unsuccessful responses use `success`, `message`, and `data` fields. Authentication uses `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register a USER account |
| `POST` | `/api/auth/login` | Public | Authenticate and return a JWT plus user |
| `POST` | `/api/auth/logout` | Authenticated | Revoke the current token |
| `PATCH` | `/api/auth/me` | Authenticated | Update account details |
| `GET` | `/api/events` | Public or authenticated | List upcoming events with pagination |
| `GET` | `/api/events/search` | Public or authenticated | Search events by name, venue, category, date, or price |
| `POST` | `/api/events/:id/book` | Authenticated USER | Create a booking |
| `POST` | `/api/events` | Authenticated ADMIN | Create an event |
| `PUT` | `/api/events/:id` | Authenticated ADMIN | Update an event |
| `DELETE` | `/api/events/:id` | Authenticated ADMIN | Delete an event without bookings |
| `POST` | `/api/events/:id/add-seats` | Authenticated ADMIN | Increase event capacity |
| `GET` | `/api/events/:id/photo` | Public | Retrieve an event photo |
| `PUT` | `/api/events/:id/photo` | Authenticated ADMIN | Upload or replace a JPEG, PNG, or WebP photo (up to 4 MB; raw image body) |
| `DELETE` | `/api/events/:id/photo` | Authenticated ADMIN | Remove an event photo |
| `GET` | `/api/bookings/me` | Authenticated | List the signed-in user's bookings with pagination |
| `POST` | `/api/bookings/:id/cancel` | Authenticated | Cancel an owned, confirmed, pre-event booking |

Event search and listing support `page` and `limit`. Event search also supports `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, and `maxPrice`.

## Database Design

The Prisma schema contains `User`, `Event`, `EventPhoto`, `Booking`, and `RevokedToken` models. UUIDs identify users, events, and bookings. Email and event-code values are unique. Photo binary data and its media type are stored separately from event list results in PostgreSQL; the event stores a photo update timestamp for cache-busted image URLs. Booking and event deletion restrictions prevent referential damage.

```mermaid
erDiagram
    USER {
        uuid id PK
        string name
        string email UK
        string password
        enum role
        string city
        string state
        string country
    }

    EVENT {
        uuid id PK
        string eventCode UK
        string name
        string venue
        string category
        datetime dateTime
        string city
        string state
        string country
        decimal ticketPrice
        int totalSeats
        int availableSeats
        datetime photoUpdatedAt
    }

    EVENT_PHOTO {
        uuid eventId PK, FK
        string mimeType
        bytes data
        datetime updatedAt
    }

    BOOKING {
        uuid id PK
        uuid userId FK
        uuid eventId FK
        int tickets
        decimal unitPrice
        decimal totalPrice
        enum status
        datetime bookedAt
    }

    REVOKED_TOKEN {
        string tokenHash PK
        datetime expiresAt
        datetime createdAt
    }

    USER ||--o{ BOOKING : creates
    EVENT ||--o{ BOOKING : receives
    EVENT ||--o| EVENT_PHOTO : has
```

## Authentication & Authorization

- Registration enforces a valid email, required name and email, and an eight-character minimum password.
- Passwords are hashed with bcrypt at cost 12.
- Login returns a signed JWT containing the user ID and email with a seven-day expiry.
- Protected routes require a bearer token.
- The middleware verifies the JWT, checks a SHA-256 token revocation hash, and loads the current database user and role.
- Logout records the token hash in `RevokedToken`.
- `requireUser` and `requireAdmin` enforce role access on API operations.
- Frontend protected and admin route guards mirror server authorization and restore sessions through `sessionStorage`.

The repository exposes a default JWT fallback in development code. Production deployments should always set `JWT_SECRET`.

## Testing & Code Quality

### Test commands

From `server/`:

```bash
npm test
npm run test:watch
npm run test:coverage
```

From `client/`:

```bash
npm run lint
npm run typecheck
npm run build
```

The backend test suite covers authentication, event operations, and booking operations with Jest and Supertest. A smoke test verifies the Jest configuration. The frontend `build` and `typecheck` commands passed in verification.

The complete backend suite could not finish reliably in the current environment because its configured PostgreSQL host was unreachable. This is a database-connectivity limitation, not a verified pass/fail result for the application tests.

## Key Engineering Decisions

- **Separated React and Express applications:** independent dependencies and scripts keep UI development, API contracts, and deployment concerns isolated.
- **Prisma repositories with controller/service layers:** HTTP concerns remain separate from validation and database operations.
- **Serializable booking and cancellation transactions:** prevents duplicate or concurrent seat updates from corrupting inventory.
- **UUID and Decimal database types:** UUIDs avoid exposing sequential identifiers and Decimal values preserve monetary precision.
- **JWT revocation table:** logout remains enforceable until the token expires instead of merely deleting browser state.
- **Role middleware plus route guards:** authorization is enforced by the API and reflected consistently in the frontend.
- **Explicit API response wrapper:** clients receive a stable success/message/data contract.

## Screenshots / Demo

The repository includes the `AfterHours Design.excalidraw` UI source of truth but no captured application screenshots.

- [UI design source](Screenshots/AfterHours%20Design.excalidraw)
- [Benefit artwork](client/public/images/benefits/upfront-pricing.png)
- [Personalized recommendations artwork](client/public/images/benefits/personalised-recommendations.png)
- [Easy ticketing artwork](client/public/images/benefits/easy-ticketing.png)

## Challenges & Solutions

1. **Preventing overselling under concurrent requests**  
   Booking operations use Prisma transactions with serializable isolation and re-check available capacity before creating the booking.

2. **Keeping cancellation and seat restoration consistent**  
   Cancellation verifies booking ownership, status, and event start time, then updates the booking and increments available seats in one transaction.

3. **Enforcing authorization across two application layers**  
   The API uses JWT and role middleware for security, while React route guards redirect unauthenticated and unauthorized users to the correct experience.

## Future Improvements

- Add CI workflows for linting, type checking, frontend builds, and backend tests
- Add integration-test database provisioning for deterministic local and CI runs
- Add real payment-gateway processing and payment state
- Add QR or signed barcode verification for physical ticket admission
- Add event images, favorites, notifications, and audit logging
- Add token refresh and shorter-lived access tokens
- Add API documentation through OpenAPI/Swagger

## AI Usage

I used Claude to understand the requirements and codebase, think through design choices, and plan features. I used ChatGPT and Gemini to help implement features, debug issues, and review code. I reviewed and adapted their suggestions as I worked.
AI helped me explore ideas and move through implementation more efficiently. I still needed to understand how each change fit the project, check the results, and make adjustments. The prompts and development history are in [`prompts.md`](prompts.md).

## Author

**Raj Patel**

- GitHub: [@Rajpatel148](https://github.com/Rajpatel148)
