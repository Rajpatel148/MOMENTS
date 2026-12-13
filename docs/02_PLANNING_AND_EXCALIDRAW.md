# MOMENTS --- Planning and Visual Design

## 1. Purpose

This document records the planning decisions made before and during
implementation of MOMENTS. It covers requirement decomposition, frontend
wireframe planning, design direction, assumptions, and technology
selection.

## 2. Requirement Decomposition

The application requirements were divided into modules so that they
could be implemented and tested independently:

1.  Authentication and account management.
2.  Event management.
3.  Event discovery and search.
4.  Ticket booking.
5.  Booking history and cancellation.
6.  Administrator operations.
7.  Bookmark / wishlist management.
8.  Frontend integration and deployment.

This decomposition helps keep the implementation manageable and makes it
easier to identify dependencies between modules.

## 3. Excalidraw-Based UI Planning

Excalidraw was used to create a visual plan for the frontend before
implementation. The wireframe was inspired by the event discovery
experience of DICE and adapted for the MOMENTS requirements.

![alt text](<Screenshot 2026-12-13 102509.png>)

## 4. Design Assumptions

1.  The platform has regular-user and administrator roles.
2.  Guests can browse events, while protected operations require
    authentication.
3.  Event data is maintained by administrators.
4.  The backend is the source of truth for ticket price and
    availability.
5.  Booking and cancellation must preserve database consistency.
6.  Event location is stored as city, state, and country rather than
    requiring latitude and longitude input.
7.  Bookmarks do not reserve tickets.
8.  Payment gateway integration is not assumed as a mandatory core
    feature.
9.  The wireframes are a design reference; the implementation may refine
    layouts while preserving the planned user workflows.

## 5. Technology Selection

  Layer               Technology           Purpose
  ------------------- -------------------- --------------------------------
  Frontend            React                UI development
  Language            TypeScript           Type safety
  Styling             Tailwind CSS         Responsive styling
  Build tool          Vite                 Frontend development and build
  Routing             React Router         Client-side navigation
  Backend runtime     Node.js              Server-side execution
  Backend framework   Express              REST API
  Language            TypeScript           Backend type safety
  Database            PostgreSQL           Persistent storage
  ORM                 Prisma               Database schema and queries
  Authentication      JWT                  Token-based authentication
  Validation          Zod                  Request validation
  Testing             Jest and Supertest   Automated tests
  Version control     Git and GitHub       Source control
  Deployment          Vercel               Hosting and deployment

The table records the selected/planned stack discussed for the project.
Exact installed package versions should be taken from the repository's
package files.

## 6. Design System Direction

The visual direction uses a restrained palette and consistent reusable
components.

Suggested design tokens discussed for MOMENTS:

  Token                    Value
  ------------------------ -----------
  Primary background       `#000000`
  Primary foreground       `#FFFFFF`
  Light surface            `#EEEEEE`
  Border / muted surface   `#D9D9D9`
  Secondary dark           `#333333`
  Muted text               `#595959`
  Accent                   `#0000FE`

Typography and component decisions: - Use a strong sans-serif type
system. - Use Lucide React for icons. - Reuse event cards, buttons, form
controls, and navigation components. - Keep spacing, colors, radii, and
typography centralized rather than duplicating styles. - Preserve
responsive behavior across desktop and mobile layouts.

These values are design references; the actual Tailwind configuration is
the implementation source of truth.

## 7. Development Planning Approach

The project is planned in modules. Backend functionality and business
rules are established before full frontend integration.

The intended sequence is:

1.  Project setup and requirement understanding.
2.  Database design and authentication.
3.  Event management APIs.
4.  Booking and cancellation APIs.
5.  Bookmark APIs.
6.  Frontend implementation.
7.  Integration and regression testing.
8.  Deployment and documentation.

## 8. Test-Driven Development

The backend follows the Red-Green-Refactor cycle:

1.  **Red:** Write a test for the expected behavior and confirm it
    fails.
2.  **Green:** Implement the minimum code required to pass.
3.  **Refactor:** Improve the implementation while preserving passing
    tests.

Git commits are used to record meaningful milestones. The assessment's
AI co-author attribution and original AI chat-history requirements must
also be followed where applicable.

## 9. Planning Artifacts

The Excalidraw wireframe is the visual reference for frontend
development. The requirement analysis, HLD, API documentation, database
documentation, and testing documentation should be maintained as
separate artifacts and updated when the implementation changes.
