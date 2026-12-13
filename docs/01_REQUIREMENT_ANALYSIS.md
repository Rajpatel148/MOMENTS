# MOMENTS --- Requirement Analysis

## 1. Project Overview

**Project:** MOMENTS -- Event Ticket Booking Platform\
**Project type:** Full-stack web application\
**Primary purpose:** Enable users to discover events, book tickets, and
manage their bookings, while allowing administrators to manage events
and ticket availability.

This document is based on the Incubyte Event Ticket Booking System
assessment and the MOMENTS features and decisions discussed during
project planning.

## 2. Problem Identification

Event discovery and ticket booking involve several activities: finding
events, reviewing event details, checking availability, booking tickets,
and managing reservations. A centralized platform can make these
activities easier to access and manage.

The system needs to address the following problems:

-   Users need a centralized place to discover upcoming events.
-   Users need to search and filter events by relevant information such
    as name, venue, category, date, price, and location.
-   Users need to book tickets and review their own bookings.
-   Administrators need controlled tools to create and maintain event
    information and ticket availability.
-   The system must prevent invalid bookings and inconsistent seat
    counts.
-   Users need a controlled cancellation process.

## 3. Proposed Solution

MOMENTS is a web-based event discovery and ticket booking platform. It
provides a public event discovery experience, authenticated user
features, and administrator event management.

The backend is responsible for authentication, authorization,
validation, business rules, and persistent data operations. The frontend
provides the user interface and communicates with the backend through
REST APIs.

## 4. Project Objectives

1.  Build a responsive event discovery platform.
2.  Implement user registration and login.
3.  Provide event search and filtering.
4.  Allow authenticated users to book tickets.
5.  Maintain accurate booking records and seat availability.
6.  Allow users to view and cancel eligible bookings.
7.  Provide administrator event management functionality.
8.  Maintain data integrity and secure access.
9.  Use automated tests and a Test-Driven Development workflow.
10. Keep the application modular and maintainable.

## 5. Stakeholders and User Roles

### 5.1 Guest

-   Browse publicly available events.
-   View event information.
-   Access login and registration.

Protected operations such as booking require authentication.

### 5.2 Registered User

-   Browse upcoming events.
-   Search and filter events.
-   View event details.
-   Book tickets.
-   View personal bookings.
-   Cancel eligible bookings.
-   Update account details.
-   Bookmark and remove bookmarked events.

### 5.3 Administrator

-   View all events.
-   Create events.
-   Update event information.
-   Delete events.
-   Add seats to existing events.
-   Review event and availability information.

## 6. Functional Requirements

### 6.1 Authentication and Account Management

  -----------------------------------------------------------------------
  ID                                  Requirement
  ----------------------------------- -----------------------------------
  FR-01                               Users can register an account.

  FR-02                               Users can log in.

  FR-03                               Authenticated users can log out.

  FR-04                               Authenticated users can update
                                      account details.

  FR-05                               Protected operations require
                                      authentication.

  FR-06                               Administrator operations require
                                      administrator authorization.
  -----------------------------------------------------------------------

### 6.2 Event Management

  ID      Requirement
  ------- -------------------------------------------------------
  FR-07   Administrators can create events.
  FR-08   Users can view upcoming events.
  FR-09   Administrators can view all events.
  FR-10   Users can search events by name, venue, and category.
  FR-11   Users can filter events by date and price range.
  FR-12   Administrators can update events.
  FR-13   Administrators can delete events.
  FR-14   Administrators can add seats to events.

Each event is expected to contain a unique ID, unique event code, name,
venue, category, date and time, ticket price, seat information, and
location information.

### 6.3 Ticket Booking

  ID      Requirement
  ------- ------------------------------------------------------
  FR-15   Authenticated users can book event tickets.
  FR-16   Users can select ticket quantity.
  FR-17   The system calculates the booking total.
  FR-18   Successful bookings are persisted.
  FR-19   Available seats decrease after a successful booking.
  FR-20   Users can view their own bookings.
  FR-21   Users can cancel eligible bookings.
  FR-22   Cancelled tickets are returned to availability.

### 6.4 Bookmarks / Wishlist

These are additional MOMENTS product features beyond the assessment's
listed core requirements.

  -----------------------------------------------------------------------
  ID                                  Requirement
  ----------------------------------- -----------------------------------
  FR-23                               Authenticated users can bookmark
                                      events.

  FR-24                               Users can remove bookmarks.

  FR-25                               Users can view their saved events.

  FR-26                               Users can filter event listings by
                                      all events or bookmarked events.
  -----------------------------------------------------------------------

A bookmark must not reserve tickets or modify event seat availability.

## 7. Non-Functional Requirements

  -----------------------------------------------------------------------
  Category                            Requirement
  ----------------------------------- -----------------------------------
  Security                            Secure authentication and
                                      role-based authorization.

  Reliability                         Booking operations must preserve
                                      correct seat availability.

  Data integrity                      Enforce unique event codes and
                                      valid relationships.

  Maintainability                     Use modular, readable code.

  Usability                           Provide a responsive and
                                      understandable interface.

  Testability                         Automate tests for important
                                      business rules.

  Performance                         Use efficient queries and
                                      appropriate validation.

  Extensibility                       Keep modules sufficiently
                                      independent for future changes.
  -----------------------------------------------------------------------

## 8. Business Rules and Constraints

### 8.1 Unique Event Code

No two events may share an event code. Creation or update using an
existing code must be rejected with a clear error.

### 8.2 Ticket Quantity

-   Quantity must be a whole number.
-   Minimum quantity is one.
-   Quantity must not exceed available seats.
-   An invalid request must not change available seats.

### 8.3 Event Date

An event that has already started cannot be booked.

### 8.4 Booking Record

A successful booking must store the user, event, ticket quantity, total
price at booking time, booking date and time, and booking status.

### 8.5 Cancellation

-   Only the booking owner can cancel.
-   Cancellation is allowed only before the event starts.
-   A booking cannot be cancelled twice.
-   Tickets must be restored exactly once.

## 9. Assumptions and Scope Boundaries

The following are planning assumptions and should be checked against the
implementation:

1.  The system has regular-user and administrator roles.
2.  Visitors can browse events without authentication.
3.  Booking and personal account operations require authentication.
4.  Event information is managed by administrators.
5.  The backend calculates booking totals using the stored event price.
6.  PostgreSQL is the persistent data store.
7.  Event locations are represented by city, state, and country;
    latitude and longitude input is not required for the planned user
    flow.
8.  Bookmarks are personal to each authenticated user.
9.  A payment provider is not assumed as part of the core booking
    design.

## 10. Source and Traceability

The original assessment requires a REST backend, persistent database,
authentication, event management, booking and cancellation rules, a
React frontend, TDD, Git history, AI usage transparency, and delivery
documentation.

This document describes requirements and planning intent. It does not
claim that every requirement is already implemented. Implementation
status should be verified against the current repository and test
results.
