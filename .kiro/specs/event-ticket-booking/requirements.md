# Requirements Document

## Introduction

This document defines the requirements for an Event Ticket Booking System—a full-stack web application that enables users to browse, search, and book tickets for events, while administrators manage event listings and seating. The system follows Test-Driven Development (TDD) principles and uses Node.js with TypeScript, Express, PostgreSQL, and a React frontend with Tailwind CSS.

The application serves two user roles:
- **Regular Users**: Can register, log in, browse events, book tickets, view their bookings, and cancel bookings before events start.
- **Admin Users**: Have all regular user capabilities plus the ability to create, update, delete events, and add seats to events.

## Glossary

| Term | Definition |
|------|------------|
| System | The Event Ticket Booking System application |
| User | A registered individual who can browse events and book tickets |
| Admin | A user with elevated privileges to manage events |
| Event | A scheduled occurrence (concert, conference, sports, theatre) with a specific date, venue, and available tickets |
| Event Code | A unique alphanumeric identifier for each event |
| Booking | A record of a user's ticket purchase for a specific event |
| Seats Available | The current number of tickets that can be booked for an event |
| JWT | JSON Web Token used for authentication |
| Protected Endpoint | An API endpoint requiring valid authentication |
| Cancelled Booking | A booking whose status has been changed from confirmed to cancelled |

## Requirements

### Requirement 1: User Registration

**User Story:** As a visitor, I want to register an account so that I can book tickets for events.

#### Acceptance Criteria

1.1 WHEN a visitor submits valid registration data (email, password, name), THE System SHALL create a new user account and return a success response with the user's details (excluding password).

1.2 WHEN a visitor submits a registration request with an email that already exists, THE System SHALL reject the request with a clear error message indicating the email is already registered.

1.3 WHEN a visitor submits a registration request with an invalid email format, THE System SHALL reject the request with a validation error.

1.4 WHEN a visitor submits a registration request with a password shorter than 8 characters, THE System SHALL reject the request with a validation error.

1.5 THE System SHALL store user passwords using secure hashing (bcrypt) and never store or return plain-text passwords.

### Requirement 2: User Login

**User Story:** As a registered user, I want to log in so that I can access protected features.

#### Acceptance Criteria

2.1 WHEN a user submits valid login credentials (email and password), THE System SHALL return a JWT token and user details.

2.2 WHEN a user submits invalid login credentials, THE System SHALL reject the request with an authentication error without revealing whether the email or password was incorrect.

2.3 THE System SHALL generate JWT tokens that expire after a configurable duration (default 24 hours).

### Requirement 3: Admin Registration

**User Story:** As an administrator, I want to register admin accounts so that I can manage events.

#### Acceptance Criteria

3.1 WHEN an authenticated admin submits a valid admin registration request, THE System SHALL create a new admin user account.

3.2 WHEN a non-admin user attempts to create an admin account, THE System SHALL reject the request with a forbidden error.

3.3 WHEN the system is initialized with no admin users, THE System SHALL allow the first admin registration without authentication (bootstrap admin).

### Requirement 4: Event Creation

**User Story:** As an admin, I want to create events so that users can book tickets.

#### Acceptance Criteria

4.1 WHEN an admin submits valid event data (event code, name, venue, category, date/time, ticket price, seats available), THE System SHALL create a new event and return the event details with a unique ID.

4.2 WHEN an admin submits an event with an event code that already exists, THE System SHALL reject the request with a clear error message indicating the event code is already in use.

4.3 WHEN an admin submits an event with missing required fields, THE System SHALL reject the request with validation errors specifying which fields are missing.

4.4 WHEN a non-admin user attempts to create an event, THE System SHALL reject the request with a forbidden error.

4.5 THE System SHALL validate that the event category is one of: concert, conference, sports, theatre.

4.6 THE System SHALL validate that ticket price is a positive number.

4.7 THE System SHALL validate that seats available is a positive whole number.

### Requirement 5: Event Listing

**User Story:** As a user, I want to view all upcoming events so that I can decide which to attend.

#### Acceptance Criteria

5.1 WHEN an authenticated user requests the events list, THE System SHALL return all events whose date/time is in the future.

5.2 THE System SHALL return events sorted by date/time in ascending order (soonest first).

5.3 THE System SHALL include for each event: id, event code, name, venue, category, date/time, ticket price, and seats available.

### Requirement 6: Event Search

**User Story:** As a user, I want to search and filter events so that I can find events matching my interests.

#### Acceptance Criteria

6.1 WHEN a user searches with a name query, THE System SHALL return events whose name contains the search term (case-insensitive).

6.2 WHEN a user searches with a venue filter, THE System SHALL return events at the specified venue.

6.3 WHEN a user searches with a category filter, THE System SHALL return events in the specified category.

6.4 WHEN a user searches with a date range (start date and/or end date), THE System SHALL return events within that date range.

6.5 WHEN a user searches with a price range (min and/or max), THE System SHALL return events with ticket prices within that range.

6.6 WHEN a user provides multiple search criteria, THE System SHALL return events matching all specified criteria (AND logic).

### Requirement 7: Event Update

**User Story:** As an admin, I want to update event details so that I can correct or modify event information.

#### Acceptance Criteria

7.1 WHEN an admin submits valid update data for an existing event, THE System SHALL update the event and return the updated details.

7.2 WHEN an admin attempts to update an event code to one that already exists on another event, THE System SHALL reject the request with a clear error.

7.3 WHEN a non-admin user attempts to update an event, THE System SHALL reject the request with a forbidden error.

7.4 WHEN an admin attempts to update a non-existent event, THE System SHALL return a not found error.

### Requirement 8: Event Deletion

**User Story:** As an admin, I want to delete events so that I can remove cancelled or erroneous listings.

#### Acceptance Criteria

8.1 WHEN an admin requests deletion of an existing event, THE System SHALL remove the event and return a success confirmation.

8.2 WHEN a non-admin user attempts to delete an event, THE System SHALL reject the request with a forbidden error.

8.3 WHEN an admin attempts to delete a non-existent event, THE System SHALL return a not found error.

### Requirement 9: Ticket Booking

**User Story:** As a user, I want to book tickets for an event so that I can attend it.

#### Acceptance Criteria

9.1 WHEN a user submits a booking request with a valid number of tickets (at least 1, not exceeding seats available), THE System SHALL create a booking record with status "confirmed" and decrease seats available by the requested amount.

9.2 WHEN a user submits a booking request with ticket count less than 1, THE System SHALL reject the request with a validation error and not modify seats available.

9.3 WHEN a user submits a booking request with ticket count exceeding seats available, THE System SHALL reject the request with an error indicating insufficient seats and not modify seats available.

9.4 WHEN a user submits a booking request with a non-integer ticket count, THE System SHALL reject the request with a validation error.

9.5 WHEN a user attempts to book tickets for an event whose date/time has passed, THE System SHALL reject the request with an error indicating the event has already occurred.

9.6 THE System SHALL store each booking with: booking ID, user ID, event ID, number of tickets, total price (ticket price × tickets), booking date/time, and status.

9.7 THE System SHALL calculate total price using the ticket price at the time of booking.

### Requirement 10: Add Seats to Event

**User Story:** As an admin, I want to add seats to an event so that I can increase capacity.

#### Acceptance Criteria

10.1 WHEN an admin submits a request to add seats with a valid positive whole number, THE System SHALL increase the event's seats available by that amount.

10.2 WHEN a non-admin user attempts to add seats, THE System SHALL reject the request with a forbidden error.

10.3 WHEN an admin attempts to add seats to a non-existent event, THE System SHALL return a not found error.

10.4 WHEN an admin submits a request with an invalid seat count (zero, negative, or non-integer), THE System SHALL reject the request with a validation error.

### Requirement 11: View User Bookings

**User Story:** As a user, I want to view my bookings so that I can track my ticket purchases.

#### Acceptance Criteria

11.1 WHEN an authenticated user requests their bookings, THE System SHALL return all bookings made by that user.

11.2 THE System SHALL include for each booking: booking ID, event details (name, venue, date/time), number of tickets, total price, booking date/time, and status.

11.3 THE System SHALL return bookings sorted by booking date/time in descending order (most recent first).

### Requirement 12: Cancel Booking

**User Story:** As a user, I want to cancel my booking so that I can free up tickets I no longer need.

#### Acceptance Criteria

12.1 WHEN a user cancels their own booking before the event starts, THE System SHALL mark the booking as "cancelled" and return the cancelled tickets to the event's seats available.

12.2 WHEN a user attempts to cancel another user's booking, THE System SHALL reject the request with a forbidden error.

12.3 WHEN a user attempts to cancel a booking for an event that has already started, THE System SHALL reject the request with an error.

12.4 WHEN a user attempts to cancel an already cancelled booking, THE System SHALL reject the request with an error indicating the booking is already cancelled.

12.5 WHEN a user attempts to cancel a non-existent booking, THE System SHALL return a not found error.

### Requirement 13: Frontend - User Authentication UI

**User Story:** As a visitor/user, I want registration and login forms so that I can create an account and access the system.

#### Acceptance Criteria

13.1 THE System SHALL provide a registration form with fields for name, email, and password.

13.2 THE System SHALL provide a login form with fields for email and password.

13.3 WHEN a user successfully logs in, THE System SHALL store the JWT token and redirect to the dashboard.

13.4 THE System SHALL display validation errors inline on forms when submission fails.

13.5 THE System SHALL provide a logout mechanism that clears the stored token and redirects to login.

### Requirement 14: Frontend - Event Dashboard

**User Story:** As a user, I want a dashboard showing upcoming events so that I can browse available events.

#### Acceptance Criteria

14.1 THE System SHALL display a list/grid of all upcoming events on the dashboard.

14.2 THE System SHALL show for each event: name, venue, category, date/time, ticket price, and seats available.

14.3 THE System SHALL provide visual indication when an event is sold out (seats available = 0).

14.4 THE System SHALL be responsive and work on mobile, tablet, and desktop devices.

### Requirement 15: Frontend - Event Search and Filter

**User Story:** As a user, I want search and filter controls so that I can find specific events.

#### Acceptance Criteria

15.1 THE System SHALL provide a search input for filtering events by name.

15.2 THE System SHALL provide filter controls for category, venue, date range, and price range.

15.3 WHEN filters are applied, THE System SHALL update the displayed events in real-time without full page reload.

15.4 THE System SHALL provide a way to clear all filters.

### Requirement 16: Frontend - Booking Flow

**User Story:** As a user, I want to book tickets through the UI so that I can purchase event tickets.

#### Acceptance Criteria

16.1 THE System SHALL display a "Book" button on each event card.

16.2 WHEN a user clicks "Book", THE System SHALL show a dialog/modal to select the number of tickets.

16.3 WHILE the event has zero seats available, THE System SHALL disable the "Book" button and display "Sold Out".

16.4 WHILE the event's date/time has passed, THE System SHALL disable the "Book" button and display "Event Ended".

16.5 WHEN booking succeeds, THE System SHALL show a success message and update the seats available display.

16.6 WHEN booking fails, THE System SHALL display the error message from the API.

### Requirement 17: Frontend - My Bookings Page

**User Story:** As a user, I want a "My Bookings" page so that I can view and manage my bookings.

#### Acceptance Criteria

17.1 THE System SHALL display a list of the logged-in user's bookings.

17.2 THE System SHALL show for each booking: event name, date/time, tickets, total price, booking date, and status.

17.3 THE System SHALL display a "Cancel" button on bookings that can be cancelled (confirmed status and event not yet started).

17.4 WHEN a user clicks "Cancel", THE System SHALL prompt for confirmation before cancelling.

17.5 WHEN cancellation succeeds, THE System SHALL update the booking status display to "cancelled".

### Requirement 18: Frontend - Admin Event Management

**User Story:** As an admin, I want UI controls to manage events so that I can create, update, and delete events.

#### Acceptance Criteria

18.1 WHILE a user is logged in as admin, THE System SHALL display event management controls (Add, Edit, Delete buttons).

18.2 THE System SHALL provide a form to add new events with all required fields.

18.3 THE System SHALL provide a form to edit existing events, pre-populated with current values.

18.4 WHEN an admin clicks "Delete", THE System SHALL prompt for confirmation before deleting.

18.5 THE System SHALL provide a form/button to add seats to an existing event.

18.6 WHILE a user is not an admin, THE System SHALL hide admin-only controls.

### Requirement 19: API Security

**User Story:** As the system owner, I want protected endpoints to be secure so that unauthorized access is prevented.

#### Acceptance Criteria

19.1 WHEN a request to a protected endpoint lacks a valid JWT token, THE System SHALL return a 401 Unauthorized error.

19.2 WHEN a request to an admin-only endpoint is made by a non-admin user, THE System SHALL return a 403 Forbidden error.

19.3 THE System SHALL validate JWT tokens for expiration and signature integrity.

### Requirement 20: Testing Requirements

**User Story:** As a developer, I want comprehensive tests so that the system is reliable and follows TDD principles.

#### Acceptance Criteria

20.1 THE System SHALL have unit tests for all business logic (services, validators, utilities).

20.2 THE System SHALL have integration tests for all API endpoints.

20.3 THE System SHALL have frontend component tests for critical user interactions.

20.4 THE System SHALL achieve a minimum of 80% code coverage on backend logic.

20.5 THE System SHALL follow the Red-Green-Refactor TDD pattern, evidenced in commit history.
