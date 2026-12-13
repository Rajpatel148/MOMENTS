# MOMENTS --- Development Plan

## 1. Development Strategy

MOMENTS is developed in incremental modules. Each phase has a defined
objective, implementation scope, and verification activities.

The overall approach is backend-first for core business rules, followed
by frontend integration and end-to-end verification.

## 2. Development Phases

### Phase 1 --- Project Setup and Requirement Understanding

**Objective:** Establish the project foundation.

Tasks: - Review the assessment requirements. - Identify functional and
non-functional requirements. - Finalize the technology stack. - Design
frontend wireframes using Excalidraw. - Plan backend architecture. -
Initialize frontend and backend projects. - Configure Git and the
project structure.

**Expected output:** Initial project structure, requirement analysis,
and design references.

### Phase 2 --- Database Design and Authentication

**Objective:** Establish persistent storage and secure access.

Tasks: - Design Prisma models. - Configure PostgreSQL. - Generate and
apply migrations. - Implement registration. - Implement login. -
Implement authentication middleware. - Implement role-based
authorization. - Implement logout and account update functionality.

**Verification:** Automated tests for authentication and account
operations.

### Phase 3 --- Event Management APIs

**Objective:** Implement event administration and discovery.

Tasks: - Implement event creation. - Implement event listing. - Support
administrator access to all events. - Implement event search. -
Implement date and price filtering. - Implement event updates. -
Implement event deletion. - Implement seat addition. - Enforce unique
event codes.

**Verification:** Tests for event operations, authorization, validation,
and search behavior.

### Phase 4 --- Booking and Cancellation APIs

**Objective:** Implement the ticket booking lifecycle.

Tasks: - Implement ticket booking. - Validate ticket quantity. - Prevent
booking events that have already started. - Calculate total booking
price. - Decrement available seats atomically. - Implement personal
booking history. - Implement booking cancellation. - Restore seats after
valid cancellation.

**Verification:** Tests for successful booking, invalid quantity,
insufficient seats, past events, ownership, repeated cancellation, and
seat consistency.

### Phase 5 --- Bookmark / Wishlist APIs

**Objective:** Allow authenticated users to save events.

Tasks: - Add the EventBookmark database model and relations. - Create
and apply the migration. - Implement bookmark creation. - Implement
bookmark removal. - Retrieve the current user's bookmarks. - Check
bookmark status. - Handle duplicate bookmark requests.

**Verification:** Tests for authentication, ownership, duplicate
handling, and database relationships.

### Phase 6 --- Frontend Development

**Objective:** Build the MOMENTS interface using the Excalidraw
wireframes as a reference.

Tasks: - Configure the design system. - Configure routing. - Build the
public home page. - Build login and registration pages. - Build the
event discovery dashboard. - Build reusable event cards. - Build event
details. - Integrate ticket booking. - Build My Tickets. - Build account
details. - Integrate bookmarks. - Build administrator dashboard. - Build
create/edit event interfaces. - Integrate backend APIs.

**Verification:** Frontend tests where available, API integration
checks, responsive behavior, and loading/empty/error states.

### Phase 7 --- Integration and Testing

**Objective:** Verify the complete application.

Tasks: - Test frontend/backend integration. - Verify authentication and
role-based access. - Verify event discovery and filtering. - Test
complete booking workflows. - Test booking cancellation. - Test bookmark
workflows. - Verify database consistency. - Run regression tests. - Fix
identified defects.

**Verification:** Automated test results and manual end-to-end checks.

### Phase 8 --- Deployment and Documentation

**Objective:** Prepare the application for delivery.

Tasks: - Configure production environment variables. - Configure
frontend and backend deployment. - Connect the production PostgreSQL
database. - Verify API routing. - Test the deployed application. -
Prepare README documentation. - Add application screenshots. - Generate
a test report. - Maintain AI usage documentation and original prompt
history.

**Expected output:** Deployed application and assessment deliverables.

## 3. Test-Driven Development Workflow

The backend follows the Red-Green-Refactor cycle.

  Stage      Activity
  ---------- ---------------------------------------------------------
  Red        Write a test for expected behavior and verify it fails.
  Green      Implement the minimum code needed to pass the test.
  Refactor   Improve code while preserving passing tests.
  Commit     Record the completed development milestone.

Tests should cover both successful and failure scenarios.

Examples: - Valid registration and duplicate email registration. - Valid
login and invalid credentials. - Admin and non-admin authorization. -
Unique and duplicate event codes. - Valid and invalid ticket
quantities. - Successful booking and insufficient seats. - Valid and
invalid cancellation. - Booking ownership checks. - Duplicate bookmark
requests.

## 4. Git and Version Control

Git is used to track development progress. Changes should be grouped
into meaningful commits.

Example commit messages:

``` text
chore: initialize frontend and backend
feat(auth): implement registration and login
feat(events): implement event management APIs
feat(bookings): implement ticket booking
feat(bookings): add cancellation workflow
feat(bookmarks): implement bookmark APIs
feat(frontend): build event discovery interface
feat(frontend): integrate booking workflow
test: add integration and regression coverage
```

Before committing: - Review the changed files. - Check the Git diff. -
Avoid including unrelated changes. - Run relevant tests. - Use
descriptive commit messages.

The assessment requires AI co-author attribution for commits where AI
tools were used. Follow its specified trailer format and use truthful
attribution.

## 5. AI-Assisted Development

AI tools may assist with: - Understanding requirements. - Brainstorming
architecture. - Planning database models and API structures. -
Generating test-case ideas. - Debugging errors. - Reviewing code. -
Improving documentation.

AI-generated suggestions must be reviewed and validated. The developer
remains responsible for understanding the implementation, running tests,
and verifying behavior.

The assessment also requires: - A README section titled **My AI
Usage**. - Identification of AI tools used. - An explanation of how they
were used. - A reflection on their impact. - Original AI conversation
exports in the repository's `prompts/` folder.

Original chat histories must not be replaced with summaries or edited
exports. Credentials and personal information may be redacted as allowed
by the assessment.

## 6. Completion Criteria

The project is ready for delivery when:

-   Required backend APIs are implemented.
-   Required frontend workflows are integrated.
-   Booking and cancellation rules work correctly.
-   Database relationships and constraints are maintained.
-   Automated tests have been executed and results documented.
-   The application works in the target deployment environment.
-   README, screenshots, and test report are prepared.
-   AI usage records and original prompt exports are included.

