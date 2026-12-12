# Prompt Journal — MOMENTS Event Ticket Booking System

This document records the prompts, instructions, and development decisions that shaped the MOMENTS Event Ticket Booking System.

It follows the chronological development process, from initial planning and backend implementation to frontend design, testing, debugging, and verification.

The attached **MOMENTS Design.excalidraw** wireframe was used as the primary visual reference, especially for the public event discovery page, login and signup screens, user dashboard, event details, ticket pages, account area, and admin interfaces.

AI assistance was used for planning, implementation support, code review, debugging, and testing guidance. Generated suggestions and code were reviewed and adapted where necessary as part of the development workflow.

---

## Phase 1 — Project Planning and Requirements

### Prompt 1 — Initial Project Planning

I am going to build an event ticket booking system for a project assessment. I want the work to be organized instead of jumping directly into code, and I want to use TDD wherever it makes sense. For now, give me a simple plan and help me decide what to build first. The application should have a React frontend and an Express backend.

### Prompt 2 — Identify Project Requirements

Before we start implementing, list the important requirements and assumptions. Public users should be able to discover events, create an account, log in, view event information, and book tickets. Signed-in users should have a dashboard, ticket history, and account settings. Admin users should be able to manage events and seats.

### Prompt 3 — Initial Project Documentation

Create the initial project documentation, but keep it limited to this project. I need a requirements section, a short set of ambiguities, assumptions, a high-level design, and a development plan. Make a clear distinction between confirmed requirements and choices made by us.

---

## Phase 2 — Project and Backend Foundation

### Prompt 4 — Initial Repository Setup

The first part of the repository is empty. Set up the backend and frontend as separate folders and give each one a straightforward TypeScript configuration. Do not implement business features yet. I mainly want a maintainable foundation that we can extend one feature at a time.

### Prompt 5 — Backend Dependencies and Structure

For the backend, prepare Express, TypeScript, Prisma, Jest, and Supertest. Add the basic folder structure for routes, controllers, middleware, services, utilities, tests, and application setup. A small smoke test should be enough to prove that Jest is working.

### Prompt 6 — Initial Smoke Test

Let's write the smoke test first and run it before any real feature logic is added. It should confirm that the test environment loads and that the API can respond correctly in a basic setup. If it fails, fix the configuration rather than changing the test to hide the problem.

### Prompt 7 — Review Backend Foundation

Review the initial backend structure. Tell me whether any folders or dependencies feel unnecessary at this stage. Keep everything clean and minimal, then commit the working scaffolding once I have checked it.

---

## Phase 3 — Database Design and Configuration

### Prompt 8 — Database Domain Design

Now we need to design the database. The system needs users, events, bookings, and revoked JWT records. A user has a name, email, password, role, and optional location fields. An event has an event code, name, venue, category, date and time, location, price, and seat counts. A booking connects a user to an event.

### Prompt 9 — Prisma Schema

Create the Prisma schema based on that domain. Use USER and ADMIN roles, confirmed and cancelled booking statuses, UUID primary keys, unique email and event-code fields, indexes for searches and ownership queries, Decimal fields for prices, and restrict deletion for records that have related bookings.

### Prompt 10 — PostgreSQL Connection

Do not move on to authentication just yet. First make sure Prisma can connect to a local PostgreSQL database. Add the database configuration and reusable Prisma instance, then verify that migrations can run and the schema is recognized.

### Prompt 11 — Migration History

The database foundation is ready. Let's also keep a simple migration history, including the initial schema, data constraints, and revoked-token support. Review each migration before keeping it so that it reflects the intended rules rather than only being generated code.

---

## Phase 4 — Authentication and Account Management

### Prompt 12 — Authentication Requirements

Next is authentication. Before any endpoint implementation, write down the registration and login rules. I want password hashing, JWT authentication, role-based access, generic credential errors, and logout token revocation. The password or raw JWT should never be returned as part of the normal response.

### Prompt 13 — JWT Utility

Create a JWT utility that can sign and verify a token. The payload should contain the user ID and role. It should read its secret and expiry setting from environment variables. Do not put signing logic directly inside a controller.

### Prompt 14 — Authentication Middleware

Create authentication middleware that reads the Authorization header, verifies the Bearer token, attaches the authenticated user to the request, and returns an unauthorized response for missing or invalid tokens. Role authorization can be handled separately.

### Prompt 15 — Registration Test Planning

Before writing the registration implementation, list and prioritize the test cases. The important behavior is successful registration, duplicate email, missing fields, invalid email, weak password, forced or unauthorized role values, password hashing, and unexpected database failures. Do not write a huge suite of repetitive cases.

### Prompt 16 — First Registration Test

Write the first failing test for registration. It should cover a valid user registering successfully and receiving a safe response containing a JWT and user details. Run it and confirm that the failure is because the implementation is missing, not because the test setup is wrong.

### Prompt 17 — Registration Implementation

The registration test is failing as expected. Add only the minimum code needed to make that test pass: validate the input, check whether the email already exists, create a USER account, hash the password, and generate a token.

### Prompt 18 — Refactor Registration

Now improve the registration implementation without changing the happy-path behavior. Keep route, controller, service, validation, and utility responsibilities separate. Make sure the API never sends a password and add clear validation and error responses.

### Prompt 19 — Registration Test Expansion

Continue with registration tests using the red-green-refactor cycle. Add duplicate-email coverage, required-field validation, email format validation, password rules, and database-error handling. Implement one behavior at a time and run the focused suite after each change.

### Prompt 20 — Login Test

Write a failing login test next. A valid email and password should return a JWT. The test should also confirm that the code compares passwords securely and that valid-looking but incorrect credentials produce an authentication failure.

### Prompt 21 — Login Implementation

Implement login now. Find the user by normalized email, verify the bcrypt password, and return a generated JWT with the user details. Incorrect credentials should produce the same generic error instead of revealing whether the account exists.

### Prompt 22 — Authentication Middleware Tests

Extend authentication tests to cover missing authorization headers, malformed Bearer values, invalid tokens, expired tokens, and successful access to a protected route. Make sure internal exception details are not exposed to the client.

### Prompt 23 — Logout and Token Revocation

Implement logout and revoked-token support. The server should store a hash of a token instead of the raw JWT. Once revoked, the token must fail middleware validation and cannot be reused.

### Prompt 24 — Account Update API

Add account update functionality for authenticated users. The main fields are name, city, state, and country. The API should preserve values that are not included in a request and should prevent a user from changing another account.

### Prompt 25 — Account Update Tests

Write focused tests for account updates and logout. Include missing user information, invalid input, unauthorized access, successful partial updates, and an already revoked token where relevant.

---

## Phase 5 — Event Management Backend

### Prompt 26 — Event Domain Design

Move to the event domain. The event model should include event code, name, venue, category, date and time, city, state, country, ticket price, total seats, and available seats. Search the existing API conventions before choosing response and error formats.

### Prompt 27 — Create Event Test

Write the first create-event test for an admin. It should confirm that a valid event is saved and returned correctly. Add a separate assertion that a regular user receives a forbidden response instead of being allowed to create an event.

### Prompt 28 — Create Event Implementation

Implement only the create-event behavior needed for those tests. Add admin authorization, required-field validation, positive price validation, non-negative seat validation, and clear handling for duplicate event codes.

### Prompt 29 — Event Validation Tests

Now add the remaining event validation cases. Empty values, invalid categories or dates, negative or zero seat quantities where appropriate, and past event dates should return clear API errors. Keep the controller small and put business rules in the service layer.

### Prompt 30 — Event Listing Tests

Add failing tests for listing events. Users and public consumers should receive events suitable for discovery, while admins should be able to view event-management data. Verify ordering and pagination behavior if those parameters are supported.

### Prompt 31 — Event Listing Implementation

Implement event listing with Prisma. Use a consistent response shape and keep the query filter logic predictable. Run the event tests after implementation and refactor any repeated mapping or query code.

### Prompt 32 — Event Search Tests

Write search tests for event name and company-like text. Cover matches, no matches, blank searches, and invalid search input. Once the tests fail for the right reasons, add the smallest implementation that satisfies them.

### Prompt 33 — Event Search Implementation

Implement event search and make sure it does not accidentally expose admin-only fields or allow overly broad unvalidated database input. Then use the same filtering conventions as event listing.

### Prompt 34 — Event Update Tests

The next feature is updating an event. Write tests for successful updates, missing events, unauthorized users, invalid fields, and seat changes that would conflict with existing bookings. Make these tests fail before changing the update implementation.

### Prompt 35 — Event Update Implementation

Implement admin-only event updates. Existing values should remain unchanged when a field is omitted. Seat updates need a business rule that prevents available seats from becoming inconsistent with existing bookings.

### Prompt 36 — Delete Event Tests

Write delete-event tests next. An admin should be able to delete an eligible event, a missing event should return not found, regular users should receive forbidden, and events with related bookings should not be removed accidentally.

### Prompt 37 — Delete Event and Add Seats

Implement event deletion and add-seat operations one at a time. Adding seats must accept only positive quantities, update the event safely, and remain restricted to admins.

---

## Phase 6 — Booking Backend

### Prompt 38 — First Booking Test

Start the booking domain. Write the failing tests for a successful booking first, including authentication, a valid event, available seats, positive ticket quantity, unit price, and total price. The client should not be able to provide the price.

### Prompt 39 — Booking Implementation

Implement event booking with an atomic transaction. Check the event and available seats again inside the transaction, calculate price from the event record, create the booking, and decrease available seats consistently.

### Prompt 40 — Booking Validation Tests

Add booking tests for insufficient seats, invalid quantity, missing events, unauthenticated requests, and unexpected database failures. Make sure no seats or bookings are changed when the request cannot be completed.

### Prompt 41 — My Bookings Tests

Write tests for viewing "My Bookings". The query must require authentication and always filter by the authenticated user's ID. It should support sorting and pagination and return a clear empty result.

### Prompt 42 — My Bookings Implementation

Implement get-my-bookings in the existing controller and service structure. Avoid leaking bookings belonging to another user and keep the API response consistent with the rest of the application.

### Prompt 43 — Booking Cancellation Tests

Write cancellation tests before changing the implementation. A user should cancel only their own confirmed booking, a second cancellation should fail, missing and inaccessible bookings should return the correct errors, and cancellation should restore seats.

### Prompt 44 — Booking Cancellation Implementation

Implement cancellation using an atomic operation that updates the booking status and restores the event seats together. Re-check ownership and status before changing any data.

### Prompt 45 — Backend Test Review

Review every backend test suite. Remove duplication, fix setup problems, and make sure auth, event, and booking behavior is covered with clear test names. The suite should be valuable for future changes rather than merely checking implementation details.

---

## Phase 7 — Frontend Foundation and Authentication

### Prompt 46 — Frontend Setup

Now move to the frontend. Initialize React with Vite, TypeScript, Tailwind, React Router, and organized folders for layouts, pages, route guards, auth context, services, reusable UI components, and assets.

### Prompt 47 — API Client and Auth Context

Create the API client and auth context. Login and signup should call the backend, store the returned JWT for this assessment, update current-user state, and direct the user to an appropriate page based on the role.

### Prompt 48 — Route Guards

Implement route guards for public, protected, user, and admin pages. Public-only auth pages should redirect signed-in users, admin routes should remain unavailable to regular users, and unknown or unauthorized routes should show useful fallback pages.

---

## Phase 8 — Excalidraw Design Analysis and Frontend Planning

### Prompt 48A — Inspect Excalidraw Wireframe

Before implementing the frontend design, inspect the actual MOMENTS Design.excalidraw file.

Identify the important frames and understand their purpose:

- Public homepage.
- Login and signup.
- User dashboard.
- Event details and ticket booking.
- Payment success.
- My Tickets.
- Account settings.
- Admin dashboard and event management.

For each screen, identify:

- Main layout.
- Header and navigation.
- Content sections.
- Card arrangements.
- Form fields.
- Buttons and actions.
- Navigation between screens.

Do not assume that all screens use the same layout.

Use the wireframe as the primary design reference. If a detail is unclear, explain the ambiguity before making a design decision.

### Prompt 48B — Convert Wireframe into Component Structure

Based on the inspected Excalidraw design, identify reusable frontend components.

Separate:

- Shared layouts.
- Navigation components.
- Event cards.
- Form components.
- Dashboard components.
- Booking components.
- Admin management components.

Explain which components should be shared and which should remain page-specific.

Avoid creating abstractions that are not justified by the actual wireframe.

### Prompt 48C — Compare Implementation with Wireframe

After implementing the first frontend screens, compare the actual UI with the Excalidraw reference.

Check:

- Layout differences.
- Missing sections.
- Incorrect spacing.
- Typography hierarchy.
- Component positioning.
- Responsive behavior.

Make corrections while preserving the established design system.

Do not redesign the screens based on personal preference when the wireframe already defines the intended layout.

---

## Phase 9 — Public Frontend Pages

### Prompt 49 — Public Layout and Homepage Design

Use **MOMENTS Design.excalidraw** as the visual source of truth. Build the public layout around the MOMENTS identity, including the headline area, music and event imagery, benefit cards, event discovery cards, and a consistent header and footer.

### Prompt 50 — Login and Signup Pages

Implement the signup and login screens with input validation, backend API integration, loading states, and clear error feedback. Successful authentication should update the shared auth state instead of relying on page-level duplication.

### Prompt 51 — Event Discovery Homepage

Build the event discovery homepage using real event API data where available. Include loading, empty, and error states, and format the event date, location, venue, price, and remaining seats consistently.

---

## Phase 10 — User Booking Frontend

### Prompt 52 — Event Details and Booking

Connect the event details page to the backend. A user should see event information, choose a valid ticket quantity, see the calculated total, and receive understandable feedback while the booking is in progress or if the API rejects it.

### Prompt 52A — Verify Booking API Integration

Review the event booking frontend implementation and trace the complete request flow.

Verify that:

- The selected event ID is correct.
- Ticket quantity is sent correctly.
- Authentication headers are included.
- The frontend does not send a trusted ticket price.
- Loading and error states are handled.
- The backend response is interpreted correctly.

Use the actual API service and backend implementation.

Do not replace real API integration with hardcoded booking data.

### Prompt 52B — Review Booking Logic with Tests

Review the booking implementation against the backend business rules.

Use focused tests for:

- Valid booking.
- Invalid ticket quantity.
- Insufficient seats.
- Unauthenticated request.
- Past event.
- Duplicate submission.

For example, the expected validation logic should follow this principle:

```ts
if (!Number.isInteger(quantity) || quantity < 1) {
  throw new Error("Invalid ticket quantity");
}

if (quantity > event.availableSeats) {
  throw new Error("Not enough seats available");
}
```

Treat this as an illustrative validation example. Follow the actual backend validation and error-handling conventions.

Run the relevant tests and fix failures without weakening the business rules.

### Prompt 52C — Review API Error Handling

Inspect the actual API responses and ensure the frontend handles errors consistently.

Consider:

- 400: Invalid request.
- 401: Unauthenticated.
- 403: Insufficient permissions.
- 404: Event or booking not found.
- 409: Booking conflict or insufficient seats.
- 500: Unexpected server error.

Do not assume every backend error uses the same response structure.

Create a consistent user-facing error experience without exposing internal server details.

### Prompt 53 — Booking Success Page

Implement the booking success screen and make it use the actual booking response. Show the event or ticket details that came from the API, then provide clear navigation to My Tickets or back to event discovery.

### Prompt 54 — My Tickets

Build My Tickets with the user's real bookings. Display status, event information, quantity, and price. Show cancellation controls only for a confirmed booking and include loading, empty, and error states.

### Prompt 55 — User Dashboard and Account Page

Create the user dashboard and account page. The dashboard should summarize the user's booking activity and provide useful navigation, while the account page should allow profile and location updates and reflect the backend response.

---

## Phase 11 — Admin Frontend

### Prompt 56 — Admin Dashboard and Event Management

Implement the admin experience: dashboard metrics, event creation, event editing, and seat management. Admin forms should follow the same validation expectations as the backend, and actions should receive clear success or failure feedback.

---

## Phase 12 — UI Refinement and Code Quality

### Prompt 57 — Compare Frontend with Excalidraw

Review the frontend against the Excalidraw wireframe. Improve spacing, typography, card layout, navigation, responsive behavior, and the consistent use of the centralized Tailwind theme. Do not introduce unrelated features during this pass.

### Prompt 58 — Component Refactoring

Refactor pages and components only where it makes the UI easier to maintain. Reuse shared layouts and UI pieces, remove duplicated formatting logic where practical, and keep the existing routes and public design direction intact.

---

## Phase 13 — Testing, Debugging and Verification

### Prompt 59 — Final Test and Build Review

Run the complete backend tests, frontend lint, frontend type checking or build, and a final review of any warnings. Fix only failures connected to this project and record setup or environment requirements that are not already documented.

### Prompt 59A — Investigate Frontend Build Errors

Run the frontend production build and inspect the complete terminal output.

For every actual error:

1. Identify the affected file.
2. Find the underlying cause.
3. Check whether it is related to TypeScript, imports, dependencies, routing or styling.
4. Implement the smallest appropriate fix.
5. Run the build again.
6. Confirm that the issue is resolved.

Do not suppress TypeScript errors or disable checks just to obtain a successful build.

### Prompt 59B — Investigate Backend Integration Errors

Review the browser network requests and backend logs while testing the main user journeys.

Investigate actual failures such as:

- Incorrect API URL.
- Missing authentication token.
- Incorrect request payload.
- Unexpected response structure.
- Invalid route parameters.
- Database validation errors.
- Incorrect frontend state after successful requests.

Trace the request from frontend component to API service, backend route, controller and service.

Fix the underlying issue rather than adding frontend workarounds.

### Prompt 59C — Final UI and Regression Review

Perform a final review of the application.

Check the public, user and admin journeys independently.

Verify:

- Authentication and role-based access.
- Event discovery.
- Event booking.
- Ticket history.
- Booking cancellation.
- Account updates.
- Admin event management.
- Responsive layouts.
- Empty, loading and error states.

Record any remaining known limitations honestly.

Do not claim that a feature is fully tested if only its UI has been inspected.

### Prompt 60 — Final Repository Summary

Give me a final repository summary that describes what is implemented and what is not. It should explain the Express and Prisma backend, PostgreSQL models, JWT and bcrypt authentication, booking rules, React pages, route protection, test coverage, and the wireframe-driven UI. Keep it honest and suitable for an interview discussion.

---

# Development Debugging Journal

This section records issues encountered during implementation, how they were investigated, and how they were resolved.

Only include errors that actually occurred during development.

## Issue Record 1 — Frontend Build or TypeScript Error

**Feature:** [Actual feature name]

**Observed error:**

```text
[Paste the actual terminal error here]
```

**Investigation:**

[Explain which file or dependency caused the issue and how it was identified.]

**Resolution:**

[Explain the code or configuration change made.]

**Verification:**

```bash
npm run build
```

**Result:**

[Record the actual command result.]

## Issue Record 2 — Backend API Integration Error

**Feature:** [Actual API or page]

**Observed behavior:**

[Describe what happened when the frontend called the backend.]

**Investigation:**

[Record the request payload, response status, relevant backend log or validation issue.]

**Resolution:**

[Describe the actual fix.]

**Verification:**

[Record the test or manual API request used to confirm the fix.]

## Issue Record 3 — Excalidraw Design Mismatch

**Page:** [Actual page name]

**Wireframe reference:**

[Identify the relevant Excalidraw frame.]

**Observed difference:**

[Describe what did not match the wireframe.]

**Changes made:**

[Describe the layout, spacing, typography or component changes.]

**Verification:**

[Record how the final UI was checked against the reference.]

---
