# MOMENTS --- High-Level Design (HLD)

## 1. Introduction

MOMENTS is a full-stack event discovery and ticket booking platform. It
provides public event discovery, authenticated user workflows, and
administrator event management.

This document describes the system at a high level: architecture,
application layers, logical data model, API modules, workflows, and
security considerations.

## 2. System Architecture

MOMENTS follows a client-server architecture.

-   The React frontend presents the user interface.
-   The frontend communicates with the backend through REST APIs.
-   The Express backend handles requests, authentication, validation,
    and business logic.
-   Prisma provides database access.
-   PostgreSQL stores persistent application data.

``` mermaid
flowchart TB
    U[Guest / Registered User]
    A[Administrator]

    subgraph Frontend
        UI[React + TypeScript + Tailwind]
        ROUTER[Pages and Components]
        API[API Client]
        UI --> ROUTER
        ROUTER --> API
    end

    subgraph Backend
        APP[Express Application]
        MW[Authentication and Validation Middleware]
        CTRL[Controllers]
        SVC[Services / Business Logic]
        APP --> MW
        MW --> CTRL
        CTRL --> SVC
    end

    subgraph Data Layer
        ORM[Prisma ORM]
        DB[(PostgreSQL)]
        ORM --> DB
    end

    U --> UI
    A --> UI
    API -->|HTTP REST| APP
    SVC --> ORM
```

## 3. Frontend Architecture

The frontend is responsible for:

-   Rendering pages and reusable components.
-   Handling navigation.
-   Collecting and validating user input.
-   Displaying event information.
-   Providing event search and filters.
-   Initiating booking and cancellation requests.
-   Displaying user bookings and bookmarks.
-   Providing administrator interfaces.
-   Representing loading, empty, success, and error states.

A maintainable frontend can be organized into pages, shared components,
API services, hooks/state, and utilities. The actual folder structure
should be documented from the source repository.

## 4. Backend Architecture

The backend is organized into logical layers.

### 4.1 Routes

-   Declare HTTP endpoints.
-   Map requests to controllers.
-   Attach authentication, authorization, and validation middleware.

### 4.2 Middleware

-   Authenticate requests.
-   Check roles and permissions.
-   Validate request data.
-   Handle common request processing and errors.

### 4.3 Controllers

-   Receive HTTP requests.
-   Extract request parameters and authenticated user information.
-   Call service functions.
-   Return HTTP responses.

### 4.4 Services

-   Implement business rules.
-   Perform database operations.
-   Coordinate booking and cancellation.
-   Manage event and bookmark behavior.

### 4.5 Data Access

Prisma communicates with PostgreSQL. Database constraints and
transactions are used where required to preserve data integrity.

## 5. Logical Database Design

The primary logical entities are User, Event, Booking, and
EventBookmark.

### 5.1 User

Stores registered user information and authentication data.

Expected attributes include: - ID - Name - Email - Password hash -
Role - City - State - Country

### 5.2 Event

Stores event information and seat availability.

Expected attributes include: - ID - Event code - Name - Venue -
Category - Date and time - Ticket price - Total seats - Available
seats - City - State - Country

### 5.3 Booking

Stores ticket reservation information.

Expected attributes include: - ID - User ID - Event ID - Ticket
quantity - Total price - Booking date - Status

The total price is a snapshot of the ticket price at the time of booking
multiplied by the ticket quantity.

### 5.4 EventBookmark

Stores the relationship between a user and an event they have saved.

Expected attributes include: - ID - User ID - Event ID - Created
timestamp

A unique constraint on the user/event pair prevents duplicate bookmarks.

### 5.5 Entity Relationship Diagram

``` mermaid
erDiagram
    USER ||--o{ BOOKING : creates
    EVENT ||--o{ BOOKING : receives
    USER ||--o{ EVENT_BOOKMARK : saves
    EVENT ||--o{ EVENT_BOOKMARK : bookmarked_by

    USER {
        string id PK
        string name
        string email UK
        string password
        string role
        string city
        string state
        string country
    }

    EVENT {
        string id PK
        string eventCode UK
        string name
        string venue
        string category
        datetime dateTime
        decimal ticketPrice
        int totalSeats
        int availableSeats
        string city
        string state
        string country
    }

    BOOKING {
        string id PK
        string userId FK
        string eventId FK
        int tickets
        decimal totalPrice
        datetime bookingDate
        string status
    }

    EVENT_BOOKMARK {
        string id PK
        string userId FK
        string eventId FK
        datetime createdAt
    }
```

This is a logical model, not a substitute for the actual
`schema.prisma`. Exact field types, relation names, mappings, and
constraints must be verified against the codebase.

## 6. API Module Design

### 6.1 Authentication

  Method   Endpoint               Purpose
  -------- ---------------------- ------------------------
  POST     `/api/auth/register`   Register a user
  POST     `/api/auth/login`      Authenticate a user
  POST     `/api/auth/logout`     Log out
  PUT      `/api/auth/me`         Update account details

### 6.2 Events

  Method   Endpoint                      Purpose
  -------- ----------------------------- --------------------------
  POST     `/api/events`                 Create an event
  GET      `/api/events`                 Retrieve events
  GET      `/api/events/search`          Search and filter events
  PUT      `/api/events/:id`             Update an event
  DELETE   `/api/events/:id`             Delete an event
  POST     `/api/events/:id/add-seats`   Add seats
  POST     `/api/events/:id/book`        Book tickets

### 6.3 Bookings

  Method   Endpoint                     Purpose
  -------- ---------------------------- ----------------------------------
  GET      `/api/bookings/me`           Retrieve current user's bookings
  POST     `/api/bookings/:id/cancel`   Cancel a booking

### 6.4 Bookmarks

  Method   Endpoint                           Purpose
  -------- ---------------------------------- -----------------------
  POST     `/api/bookmarks/:eventId`          Add bookmark
  DELETE   `/api/bookmarks/:eventId`          Remove bookmark
  GET      `/api/bookmarks/me`                Retrieve bookmarks
  GET      `/api/bookmarks/:eventId/status`   Check bookmark status

These are the planned/discussed API contracts. Verify exact paths,
methods, and response formats against the implemented route files before
treating this table as a final API reference.

## 7. Core Workflows

### 7.1 Authentication

1.  User submits registration or login details.
2.  Frontend sends the request to the backend.
3.  Backend validates the request.
4.  Backend creates an account or verifies credentials.
5.  Backend issues an authentication token according to the implemented
    strategy.
6.  Frontend maintains the authenticated session.

### 7.2 Event Discovery

1.  User opens the explore page.
2.  Frontend requests events.
3.  Backend applies relevant filters and retrieves matching records.
4.  Backend returns the event data.
5.  Frontend displays results and allows further filtering.

### 7.3 Ticket Booking

1.  User opens an event.
2.  User selects ticket quantity.
3.  Frontend submits the booking request.
4.  Backend validates authentication, event date, quantity, and
    availability.
5.  Backend calculates the total using the stored event ticket price.
6.  Backend creates the booking and decrements available seats
    consistently.
7.  Frontend displays the result.

The booking and seat update should be atomic to prevent overselling
under concurrent requests.

### 7.4 Booking Cancellation

1.  User requests cancellation.
2.  Backend verifies booking ownership.
3.  Backend checks booking status and event start time.
4.  Backend marks the booking cancelled.
5.  Backend restores the ticket quantity exactly once.
6.  Frontend refreshes the booking information.

### 7.5 Event Administration

1.  Administrator authenticates.
2.  Administrator opens the event management interface.
3.  Administrator creates, updates, deletes, or adds seats.
4.  Backend checks administrator permissions.
5.  Backend validates and persists the operation.

## 8. Security and Data Integrity

-   Store password hashes rather than plaintext passwords.
-   Authenticate protected API requests.
-   Enforce administrator authorization on administrative operations.
-   Scope personal bookings and bookmarks to the authenticated user.
-   Validate untrusted request input on the backend.
-   Enforce unique event codes.
-   Prevent booking quantities from exceeding available seats.
-   Use atomic database operations for booking and cancellation.
-   Prevent repeated cancellation from restoring seats multiple times.
-   Keep secrets in environment variables and out of source control.

## 9. Deployment View

The planned deployment uses Vercel for the frontend and backend
services, with PostgreSQL hosted by a compatible database provider.

The intended request flow is:

``` mermaid
flowchart LR
    Browser[User Browser]
    Vercel[Vercel Deployment]
    Client[Frontend Service]
    Server[Express Backend Service]
    DB[(PostgreSQL)]

    Browser --> Vercel
    Vercel -->|Page requests| Client
    Vercel -->|/api requests| Server
    Server --> DB
```

The exact Vercel service configuration, build commands, runtime entry
point, and environment variables must be validated against the deployed
repository.

## 10. Design Boundaries

This HLD describes the intended logical architecture. It does not claim
that every module, endpoint, database constraint, or deployment behavior
is implemented. The current source code and automated tests are the
authoritative evidence of implementation.
