# Implementation Plan: Event Ticket Booking System

## Overview

This implementation plan covers the full-stack Event Ticket Booking System using Node.js/TypeScript/Express backend with PostgreSQL and React/Tailwind frontend. The plan follows TDD principles with tests written before implementation.

## Tasks

- [x] 1. Project Setup and Configuration
  - [x] 1.1 Initialize monorepo structure with backend and frontend directories
    _Requirements: N/A (Infrastructure)_
  - [x] 1.2 Set up backend with TypeScript, Express, and PostgreSQL dependencies
    _Requirements: N/A (Infrastructure)_
  - [x] 1.3 Configure Jest for backend testing with TypeScript support
    _Requirements: 20.1, 20.2_
  - [x] 1.4 Set up frontend with React, TypeScript, Tailwind CSS, and Vite
    _Requirements: N/A (Infrastructure)_
  - [x] 1.5 Configure Jest and React Testing Library for frontend testing
    _Requirements: 20.3_
  - [x] 1.6 Create database configuration and connection module
    _Requirements: N/A (Infrastructure)_
  - [x] 1.7 Set up database migrations structure with initial schema
    _Requirements: N/A (Infrastructure)_
  - [x] 1.8 Create environment configuration (.env.example, config loader)
    _Requirements: N/A (Infrastructure)_

- [x] 2. Database Schema and Models
  - [x] 2.1 Create users table migration with role enum
    _Requirements: 1.1, 2.1, 3.1_
  - [x] 2.2 Create events table migration with category enum
    _Requirements: 4.1, 4.5_
  - [x] 2.3 Create bookings table migration with status enum and foreign keys
    _Requirements: 9.6_
  - [x] 2.4 Define TypeScript interfaces for User, Event, Booking types
    _Requirements: N/A (Infrastructure)_
  - [x] 2.5 Define DTOs for all API request/response payloads
    _Requirements: N/A (Infrastructure)_

- [x] 3. Authentication Module (TDD)
  - [x] 3.1 Write tests for password hashing utility
    _Requirements: 1.5_
  - [x] 3.2 Implement password hashing utility with bcrypt
    _Requirements: 1.5_
  - [x] 3.3 Write tests for JWT token generation and validation
    _Requirements: 2.1, 2.3, 19.3_
  - [x] 3.4 Implement JWT service (generate, validate, decode)
    _Requirements: 2.1, 2.3, 19.3_
  - [x] 3.5 Write tests for UserRepository (create, findByEmail, findById, countAdmins)
    _Requirements: 1.1, 1.2, 3.3_
  - [x] 3.6 Implement UserRepository
    _Requirements: 1.1, 1.2, 3.3_
  - [x] 3.7 Write tests for AuthService register method
    _Requirements: 1.1, 1.2, 1.3, 1.4_
  - [x] 3.8 Implement AuthService register method with validation
    _Requirements: 1.1, 1.2, 1.3, 1.4_
  - [x] 3.9 Write tests for AuthService login method
    _Requirements: 2.1, 2.2_
  - [x] 3.10 Implement AuthService login method
    _Requirements: 2.1, 2.2_
  - [x] 3.11 Write tests for AuthService registerAdmin method (bootstrap and admin-only)
    _Requirements: 3.1, 3.2, 3.3_
  - [x] 3.12 Implement AuthService registerAdmin method
    _Requirements: 3.1, 3.2, 3.3_
  - [x] 3.13 Write tests for auth middleware (authenticate, requireAdmin)
    _Requirements: 19.1, 19.2_
  - [x] 3.14 Implement auth middleware
    _Requirements: 19.1, 19.2_
  - [x] 3.15 Write integration tests for auth endpoints
    _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 3.1, 3.2, 3.3_
  - [x] 3.16 Implement AuthController and auth routes
    _Requirements: 1.1, 2.1, 3.1_

- [x] 4. Event Module (TDD)
  - [x] 4.1 Write tests for EventRepository (create, findById, findByEventCode, findAllUpcoming)
    _Requirements: 4.1, 4.2, 5.1_
  - [x] 4.2 Implement EventRepository basic methods
    _Requirements: 4.1, 4.2, 5.1_
  - [x] 4.3 Write tests for EventRepository search with criteria
    _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_
  - [x] 4.4 Implement EventRepository search method
    _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_
  - [x] 4.5 Write tests for EventRepository update and delete
    _Requirements: 7.1, 8.1_
  - [x] 4.6 Implement EventRepository update and delete methods
    _Requirements: 7.1, 8.1_
  - [x] 4.7 Write tests for EventRepository seat management (updateSeats)
    _Requirements: 10.1_
  - [x] 4.8 Implement EventRepository updateSeats method
    _Requirements: 10.1_
  - [x] 4.9 Write tests for EventService create method with validation
    _Requirements: 4.1, 4.2, 4.3, 4.5, 4.6, 4.7_
  - [x] 4.10 Implement EventService create method
    _Requirements: 4.1, 4.2, 4.3, 4.5, 4.6, 4.7_
  - [x] 4.11 Write tests for EventService findAllUpcoming and search
    _Requirements: 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_
  - [x] 4.12 Implement EventService listing and search methods
    _Requirements: 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_
  - [x] 4.13 Write tests for EventService update method with event code uniqueness
    _Requirements: 7.1, 7.2, 7.4_
  - [x] 4.14 Implement EventService update method
    _Requirements: 7.1, 7.2, 7.4_
  - [x] 4.15 Write tests for EventService delete method
    _Requirements: 8.1, 8.3_
  - [x] 4.16 Implement EventService delete method
    _Requirements: 8.1, 8.3_
  - [x] 4.17 Write tests for EventService addSeats method
    _Requirements: 10.1, 10.3, 10.4_
  - [x] 4.18 Implement EventService addSeats method
    _Requirements: 10.1, 10.3, 10.4_
  - [x] 4.19 Write integration tests for event endpoints (admin protected)
    _Requirements: 4.4, 7.3, 8.2, 10.2_
  - [x] 4.20 Implement EventController and event routes
    _Requirements: 4.1, 5.1, 6.1, 7.1, 8.1, 10.1_

- [x] 5. Booking Module (TDD)
  - [x] 5.1 Write tests for BookingRepository (create, findById, findByUserId)
    _Requirements: 9.6, 11.1_
  - [x] 5.2 Implement BookingRepository basic methods
    _Requirements: 9.6, 11.1_
  - [x] 5.3 Write tests for BookingRepository updateStatus
    _Requirements: 12.1_
  - [x] 5.4 Implement BookingRepository updateStatus method
    _Requirements: 12.1_
  - [x] 5.5 Write property test for seat consistency invariant
    _Requirements: 9.1, 9.3, 12.1_
  - [x] 5.6 Write tests for BookingService createBooking with all validation
    _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.7_
  - [x] 5.7 Implement BookingService createBooking with transaction
    _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_
  - [x] 5.8 Write tests for BookingService getUserBookings
    _Requirements: 11.1, 11.2, 11.3_
  - [x] 5.9 Implement BookingService getUserBookings
    _Requirements: 11.1, 11.2, 11.3_
  - [x] 5.10 Write property test for cancellation idempotence
    _Requirements: 12.4_
  - [x] 5.11 Write tests for BookingService cancelBooking with all validation
    _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_
  - [x] 5.12 Implement BookingService cancelBooking with transaction
    _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5_
  - [x] 5.13 Write integration tests for booking endpoints
    _Requirements: 9.1, 11.1, 12.1_
  - [x] 5.14 Implement BookingController and booking routes
    _Requirements: 9.1, 11.1, 12.1_

- [x] 6. Error Handling and Validation
  - [x] 6.1 Create custom error classes (ValidationError, AuthenticationError, etc.)
    _Requirements: 1.2, 1.3, 1.4, 2.2, 4.2, 9.2, 9.3_
  - [x] 6.2 Implement global error handler middleware
    _Requirements: N/A (Infrastructure)_
  - [x] 6.3 Write tests for input validation middleware
    _Requirements: 4.3, 9.4, 10.4_
  - [x] 6.4 Implement request validation middleware using express-validator or Zod
    _Requirements: 4.3, 9.4, 10.4_

- [x] 7. Frontend - Authentication UI
  - [x] 7.1 Set up React Router with protected routes
    _Requirements: N/A (Infrastructure)_
  - [x] 7.2 Create AuthContext for state management
    _Requirements: 13.3, 13.5_
  - [x] 7.3 Create API client with Axios and token interceptor
    _Requirements: N/A (Infrastructure)_
  - [x] 7.4 Write tests for LoginPage component
    _Requirements: 13.2, 13.4_
  - [x] 7.5 Implement LoginPage with form validation
    _Requirements: 13.2, 13.4_
  - [x] 7.6 Write tests for RegisterPage component
    _Requirements: 13.1, 13.4_
  - [x] 7.7 Implement RegisterPage with form validation
    _Requirements: 13.1, 13.4_
  - [x] 7.8 Implement logout functionality
    _Requirements: 13.5_

- [x] 8. Frontend - Event Dashboard
  - [x] 8.1 Create authApi and eventApi service modules
    _Requirements: N/A (Infrastructure)_
  - [x] 8.2 Write tests for EventCard component
    _Requirements: 14.2, 14.3_
  - [x] 8.3 Implement EventCard component with Tailwind styling
    _Requirements: 14.2, 14.3_
  - [x] 8.4 Write tests for SearchFilters component
    _Requirements: 15.1, 15.2, 15.4_
  - [x] 8.5 Implement SearchFilters component
    _Requirements: 15.1, 15.2, 15.4_
  - [x] 8.6 Write tests for DashboardPage
    _Requirements: 14.1, 15.3_
  - [x] 8.7 Implement DashboardPage with event listing and filters
    _Requirements: 14.1, 14.4, 15.3_

- [x] 9. Frontend - Booking Flow
  - [x] 9.1 Create bookingApi service module
    _Requirements: N/A (Infrastructure)_
  - [x] 9.2 Write tests for BookingModal component
    _Requirements: 16.2_
  - [x] 9.3 Implement BookingModal for ticket selection
    _Requirements: 16.2_
  - [x] 9.4 Write tests for booking button states (sold out, event ended)
    _Requirements: 16.3, 16.4_
  - [x] 9.5 Implement book button with conditional states
    _Requirements: 16.1, 16.3, 16.4_
  - [x] 9.6 Implement booking success/error feedback
    _Requirements: 16.5, 16.6_

- [x] 10. Frontend - My Bookings
  - [x] 10.1 Write tests for BookingCard component
    _Requirements: 17.2, 17.3_
  - [x] 10.2 Implement BookingCard with cancel button logic
    _Requirements: 17.2, 17.3_
  - [x] 10.3 Write tests for ConfirmDialog component
    _Requirements: 17.4_
  - [x] 10.4 Implement ConfirmDialog component
    _Requirements: 17.4_
  - [x] 10.5 Write tests for MyBookingsPage
    _Requirements: 17.1_
  - [x] 10.6 Implement MyBookingsPage
    _Requirements: 17.1, 17.5_

- [x] 11. Frontend - Admin Features
  - [x] 11.1 Write tests for EventForm component
    _Requirements: 18.2, 18.3_
  - [x] 11.2 Implement EventForm for add/edit events
    _Requirements: 18.2, 18.3_
  - [x] 11.3 Write tests for admin-only UI visibility
    _Requirements: 18.1, 18.6_
  - [x] 11.4 Implement admin controls on EventCard (edit, delete, add seats)
    _Requirements: 18.1, 18.4, 18.5_
  - [x] 11.5 Implement AdminEventsPage or admin section
    _Requirements: 18.1_

- [x] 12. Final Integration and Documentation
  - [x] 12.1 Run full test suite and ensure 80%+ backend coverage
    _Requirements: 20.4_
  - [x] 12.2 Add responsive design polish for mobile/tablet
    _Requirements: 14.4_
  - [x] 12.3 Create README.md with setup instructions and screenshots
    _Requirements: N/A (Documentation)_
  - [x] 12.4 Document AI usage in README.md "My AI Usage" section
    _Requirements: N/A (Documentation)_
  - [x] 12.5 Create prompts/ folder with AI chat history
    _Requirements: N/A (Documentation)_
  - [x] 12.6 Generate test coverage report
    _Requirements: 20.4_
  - [ ] 12.7 Deploy to Vercel/Netlify (frontend) and Railway/Render (backend)
    _Requirements: N/A (Optional)_

## Notes

- All backend tasks follow TDD: write tests first (Red), implement (Green), then refactor
- Checkpoint after each major module to verify integration
- Property tests (5.5, 5.10) validate critical business invariants
- Frontend tests focus on user interaction flows
- Task 12.7 (deployment) is optional as noted in the assessment

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.4"] },
    { "id": 2, "tasks": ["1.3", "1.5", "1.6", "1.8"] },
    { "id": 3, "tasks": ["1.7"] },
    { "id": 4, "tasks": ["2.1", "2.2", "2.3", "2.4", "2.5"] },
    { "id": 5, "tasks": ["3.1", "3.3"] },
    { "id": 6, "tasks": ["3.2", "3.4", "3.5"] },
    { "id": 7, "tasks": ["3.6", "3.7"] },
    { "id": 8, "tasks": ["3.8", "3.9"] },
    { "id": 9, "tasks": ["3.10", "3.11"] },
    { "id": 10, "tasks": ["3.12", "3.13"] },
    { "id": 11, "tasks": ["3.14", "3.15"] },
    { "id": 12, "tasks": ["3.16"] },
    { "id": 13, "tasks": ["4.1", "6.1"] },
    { "id": 14, "tasks": ["4.2", "4.3", "6.2"] },
    { "id": 15, "tasks": ["4.4", "4.5", "6.3"] },
    { "id": 16, "tasks": ["4.6", "4.7", "6.4"] },
    { "id": 17, "tasks": ["4.8", "4.9"] },
    { "id": 18, "tasks": ["4.10", "4.11"] },
    { "id": 19, "tasks": ["4.12", "4.13"] },
    { "id": 20, "tasks": ["4.14", "4.15"] },
    { "id": 21, "tasks": ["4.16", "4.17"] },
    { "id": 22, "tasks": ["4.18", "4.19"] },
    { "id": 23, "tasks": ["4.20"] },
    { "id": 24, "tasks": ["5.1"] },
    { "id": 25, "tasks": ["5.2", "5.3"] },
    { "id": 26, "tasks": ["5.4", "5.5", "5.6"] },
    { "id": 27, "tasks": ["5.7", "5.8"] },
    { "id": 28, "tasks": ["5.9", "5.10", "5.11"] },
    { "id": 29, "tasks": ["5.12", "5.13"] },
    { "id": 30, "tasks": ["5.14"] },
    { "id": 31, "tasks": ["7.1", "7.2", "7.3"] },
    { "id": 32, "tasks": ["7.4", "7.6", "8.1"] },
    { "id": 33, "tasks": ["7.5", "7.7", "7.8"] },
    { "id": 34, "tasks": ["8.2", "8.4"] },
    { "id": 35, "tasks": ["8.3", "8.5", "8.6"] },
    { "id": 36, "tasks": ["8.7"] },
    { "id": 37, "tasks": ["9.1", "9.2"] },
    { "id": 38, "tasks": ["9.3", "9.4"] },
    { "id": 39, "tasks": ["9.5", "9.6"] },
    { "id": 40, "tasks": ["10.1", "10.3"] },
    { "id": 41, "tasks": ["10.2", "10.4", "10.5"] },
    { "id": 42, "tasks": ["10.6"] },
    { "id": 43, "tasks": ["11.1", "11.3"] },
    { "id": 44, "tasks": ["11.2", "11.4"] },
    { "id": 45, "tasks": ["11.5"] },
    { "id": 46, "tasks": ["12.1", "12.2"] },
    { "id": 47, "tasks": ["12.3", "12.4", "12.5", "12.6"] },
    { "id": 48, "tasks": ["12.7"] }
  ]
}
```
