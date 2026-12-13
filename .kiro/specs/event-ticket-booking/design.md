# Technical Design Document

## Overview

This document describes the technical design for the Event Ticket Booking System—a full-stack application built with Node.js/TypeScript/Express backend, PostgreSQL database, and React/Tailwind CSS frontend. The system enables users to browse and book event tickets while administrators manage event listings.

### Key Design Decisions

1. **Monorepo Structure**: Backend and frontend in a single repository with separate directories for clear separation of concerns while enabling shared types.

2. **RESTful API Design**: Standard REST conventions with JWT-based authentication for stateless, scalable API design.

3. **Repository Pattern**: Data access through repositories to decouple business logic from database operations, facilitating testing and future database changes.

4. **Role-Based Access Control (RBAC)**: Simple two-role system (user/admin) with middleware-based authorization.

5. **Atomic Transactions**: Database transactions for booking operations to ensure data consistency.

6. **TDD Approach**: Test files co-located with implementation files, using Jest for both backend and frontend testing.

## Architecture

### System Architecture

```mermaid
graph TB
    subgraph "Frontend (React SPA)"
        UI[React Components]
        Store[State Management]
        API_Client[API Client / Axios]
    end
    
    subgraph "Backend (Express API)"
        Routes[Route Handlers]
        Middleware[Auth & Validation Middleware]
        Services[Business Logic Services]
        Repositories[Data Repositories]
    end
    
    subgraph "Database"
        PG[(PostgreSQL)]
    end
    
    UI --> Store
    Store --> API_Client
    API_Client -->|HTTP/REST| Routes
    Routes --> Middleware
    Middleware --> Services
    Services --> Repositories
    Repositories --> PG
```

### Project Structure

```
event-ticket-booking/
├── backend/
│   ├── src/
│   │   ├── config/           # Configuration (database, JWT, etc.)
│   │   ├── controllers/      # Route handlers
│   │   ├── middleware/       # Auth, validation, error handling
│   │   ├── models/           # TypeScript interfaces and types
│   │   ├── repositories/     # Database access layer
│   │   ├── services/         # Business logic
│   │   ├── utils/            # Utilities (validators, helpers)
│   │   ├── routes/           # Express route definitions
│   │   └── app.ts            # Express app setup
│   ├── tests/
│   │   ├── unit/             # Unit tests
│   │   └── integration/      # API integration tests
│   ├── migrations/           # Database migrations
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Page components
│   │   ├── hooks/            # Custom React hooks
│   │   ├── services/         # API client services
│   │   ├── context/          # React context (auth, etc.)
│   │   ├── types/            # TypeScript types
│   │   └── utils/            # Frontend utilities
│   ├── public/
│   ├── package.json
│   └── tsconfig.json
├── prompts/                  # AI chat history (assessment requirement)
├── README.md
└── package.json              # Root package for scripts
```

## Components and Interfaces

### Backend Components

#### 1. Authentication Module

**AuthController** - Handles authentication endpoints
```typescript
interface AuthController {
  register(req: Request, res: Response): Promise<void>;
  login(req: Request, res: Response): Promise<void>;
  registerAdmin(req: Request, res: Response): Promise<void>;
}
```

**AuthService** - Authentication business logic
```typescript
interface AuthService {
  register(data: RegisterDTO): Promise<UserResponse>;
  login(data: LoginDTO): Promise<AuthResponse>;
  registerAdmin(data: RegisterDTO, requestingUser?: User): Promise<UserResponse>;
  validatePassword(password: string, hash: string): Promise<boolean>;
  generateToken(user: User): string;
}
```

**AuthMiddleware** - JWT validation and authorization
```typescript
interface AuthMiddleware {
  authenticate(req: Request, res: Response, next: NextFunction): void;
  requireAdmin(req: Request, res: Response, next: NextFunction): void;
}
```

#### 2. Event Module

**EventController** - Event CRUD endpoints
```typescript
interface EventController {
  create(req: Request, res: Response): Promise<void>;
  getAll(req: Request, res: Response): Promise<void>;
  search(req: Request, res: Response): Promise<void>;
  update(req: Request, res: Response): Promise<void>;
  delete(req: Request, res: Response): Promise<void>;
  addSeats(req: Request, res: Response): Promise<void>;
}
```

**EventService** - Event business logic
```typescript
interface EventService {
  create(data: CreateEventDTO): Promise<Event>;
  findAllUpcoming(): Promise<Event[]>;
  search(criteria: EventSearchCriteria): Promise<Event[]>;
  findById(id: string): Promise<Event | null>;
  update(id: string, data: UpdateEventDTO): Promise<Event>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<Event>;
  decreaseSeats(id: string, count: number): Promise<Event>;
  increaseSeats(id: string, count: number): Promise<Event>;
}
```

#### 3. Booking Module

**BookingController** - Booking endpoints
```typescript
interface BookingController {
  book(req: Request, res: Response): Promise<void>;
  getUserBookings(req: Request, res: Response): Promise<void>;
  cancel(req: Request, res: Response): Promise<void>;
}
```

**BookingService** - Booking business logic
```typescript
interface BookingService {
  createBooking(userId: string, eventId: string, tickets: number): Promise<Booking>;
  getUserBookings(userId: string): Promise<BookingWithEvent[]>;
  cancelBooking(bookingId: string, userId: string): Promise<Booking>;
}
```

#### 4. Repository Layer

**UserRepository**
```typescript
interface UserRepository {
  create(data: CreateUserData): Promise<User>;
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  countAdmins(): Promise<number>;
}
```

**EventRepository**
```typescript
interface EventRepository {
  create(data: CreateEventData): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  findByEventCode(code: string): Promise<Event | null>;
  findAllUpcoming(): Promise<Event[]>;
  search(criteria: EventSearchCriteria): Promise<Event[]>;
  update(id: string, data: UpdateEventData): Promise<Event>;
  delete(id: string): Promise<void>;
  updateSeats(id: string, seats: number): Promise<Event>;
}
```

**BookingRepository**
```typescript
interface BookingRepository {
  create(data: CreateBookingData): Promise<Booking>;
  findById(id: string): Promise<Booking | null>;
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
  updateStatus(id: string, status: BookingStatus): Promise<Booking>;
}
```

### Frontend Components

#### 1. Page Components

| Component | Description | Route |
|-----------|-------------|-------|
| `LoginPage` | User login form | `/login` |
| `RegisterPage` | User registration form | `/register` |
| `DashboardPage` | Event listing with search/filter | `/` |
| `MyBookingsPage` | User's bookings list | `/bookings` |
| `AdminEventsPage` | Admin event management | `/admin/events` |

#### 2. Shared Components

| Component | Props | Description |
|-----------|-------|-------------|
| `EventCard` | `event: Event, onBook: fn, isAdmin: bool` | Displays event with book/edit actions |
| `BookingModal` | `event: Event, onConfirm: fn, onClose: fn` | Ticket selection dialog |
| `EventForm` | `event?: Event, onSubmit: fn` | Add/Edit event form |
| `SearchFilters` | `filters: Filters, onChange: fn` | Search and filter controls |
| `BookingCard` | `booking: Booking, onCancel: fn` | Displays booking with cancel action |
| `ConfirmDialog` | `message: string, onConfirm: fn, onCancel: fn` | Confirmation modal |

#### 3. Context Providers

**AuthContext** - Manages authentication state
```typescript
interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}
```

#### 4. API Services

**apiClient** - Axios instance with interceptors
```typescript
// Automatically adds JWT token to requests
// Handles 401 responses by clearing auth state
```

**authApi** - Authentication API calls
```typescript
interface AuthApi {
  login(data: LoginDTO): Promise<AuthResponse>;
  register(data: RegisterDTO): Promise<UserResponse>;
  registerAdmin(data: RegisterDTO): Promise<UserResponse>;
}
```

**eventApi** - Event API calls
```typescript
interface EventApi {
  getAll(): Promise<Event[]>;
  search(criteria: EventSearchCriteria): Promise<Event[]>;
  create(data: CreateEventDTO): Promise<Event>;
  update(id: string, data: UpdateEventDTO): Promise<Event>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<Event>;
}
```

**bookingApi** - Booking API calls
```typescript
interface BookingApi {
  book(eventId: string, tickets: number): Promise<Booking>;
  getMyBookings(): Promise<BookingWithEvent[]>;
  cancel(bookingId: string): Promise<Booking>;
}
```

## Data Models

### Database Schema

```mermaid
erDiagram
    users {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar name
        varchar role
        timestamp created_at
        timestamp updated_at
    }
    
    events {
        uuid id PK
        varchar event_code UK
        varchar name
        varchar venue
        varchar category
        timestamp date_time
        decimal ticket_price
        integer seats_available
        timestamp created_at
        timestamp updated_at
    }
    
    bookings {
        uuid id PK
        uuid user_id FK
        uuid event_id FK
        integer tickets
        decimal total_price
        varchar status
        timestamp booking_date
        timestamp created_at
        timestamp updated_at
    }
    
    users ||--o{ bookings : "makes"
    events ||--o{ bookings : "has"
```

### TypeScript Interfaces

```typescript
// User Types
interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  createdAt: Date;
  updatedAt: Date;
}

interface UserWithPassword extends User {
  passwordHash: string;
}

// Event Types
type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';

interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

// Booking Types
type BookingStatus = 'confirmed' | 'cancelled';

interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookingDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface BookingWithEvent extends Booking {
  event: Event;
}

// DTOs
interface RegisterDTO {
  email: string;
  password: string;
  name: string;
}

interface LoginDTO {
  email: string;
  password: string;
}

interface AuthResponse {
  token: string;
  user: Omit<User, 'passwordHash'>;
}

interface CreateEventDTO {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

interface UpdateEventDTO extends Partial<CreateEventDTO> {}

interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

interface BookTicketsDTO {
  tickets: number;
}

interface AddSeatsDTO {
  seats: number;
}
```

## Error Handling

### Backend Error Handling

**Custom Error Classes**
```typescript
class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number,
    public code: string
  ) {
    super(message);
  }
}

class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

class AuthenticationError extends AppError {
  constructor(message: string = 'Invalid credentials') {
    super(message, 401, 'AUTHENTICATION_ERROR');
  }
}

class ForbiddenError extends AppError {
  constructor(message: string = 'Access denied') {
    super(message, 403, 'FORBIDDEN_ERROR');
  }
}

class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, 404, 'NOT_FOUND_ERROR');
  }
}

class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT_ERROR');
  }
}
```

**Global Error Handler Middleware**
```typescript
function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message
      }
    });
  }
  
  // Log unexpected errors
  console.error(err);
  
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred'
    }
  });
}
```

### API Response Format

**Success Response**
```json
{
  "data": { ... },
  "message": "Operation successful"
}
```

**Error Response**
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  }
}
```

### Frontend Error Handling

- API errors displayed via toast notifications
- Form validation errors shown inline
- Network errors trigger retry prompts
- 401 responses clear auth state and redirect to login

## Testing Strategy

### Backend Testing

**Unit Tests** (Jest)
- Service layer business logic
- Validators and utilities
- Middleware functions (mocked dependencies)
- Target: 80%+ coverage

**Integration Tests** (Supertest + Jest)
- Full API endpoint testing
- Database interactions with test database
- Authentication flows
- Error scenarios

**Test Structure**
```typescript
// Example: booking.service.test.ts
describe('BookingService', () => {
  describe('createBooking', () => {
    it('should create booking and decrease seats when valid', async () => {
      // Red: Write failing test first
      // Green: Implement minimum code to pass
      // Refactor: Clean up implementation
    });
    
    it('should reject when tickets exceed available seats', async () => {});
    it('should reject when event has passed', async () => {});
    it('should reject when tickets is not a positive integer', async () => {});
  });
});
```

### Frontend Testing

**Component Tests** (React Testing Library + Jest)
- User interaction flows
- Form validation
- Conditional rendering (admin vs user)
- Loading and error states

**Test Coverage Goals**
- Backend: 80%+ code coverage
- Frontend: Critical user flows tested

## API Endpoints Reference

| Method | Endpoint | Auth | Admin | Description |
|--------|----------|------|-------|-------------|
| POST | `/api/auth/register` | No | No | Register new user |
| POST | `/api/auth/login` | No | No | Login user |
| POST | `/api/auth/register-admin` | Yes* | Yes* | Register admin |
| GET | `/api/events` | Yes | No | List upcoming events |
| GET | `/api/events/search` | Yes | No | Search events |
| POST | `/api/events` | Yes | Yes | Create event |
| PUT | `/api/events/:id` | Yes | Yes | Update event |
| DELETE | `/api/events/:id` | Yes | Yes | Delete event |
| POST | `/api/events/:id/book` | Yes | No | Book tickets |
| POST | `/api/events/:id/add-seats` | Yes | Yes | Add seats |
| GET | `/api/bookings/me` | Yes | No | Get user bookings |
| POST | `/api/bookings/:id/cancel` | Yes | No | Cancel booking |

*Bootstrap admin registration allowed without auth when no admins exist

## Correctness Properties

### Property 1: Seat Consistency

For any sequence of booking and cancellation operations, the sum of tickets in confirmed bookings plus seats available must equal the initial seat count plus any seats added.

```
∀ event: event.seatsAvailable + Σ(confirmed_bookings.tickets) = initialSeats + addedSeats
```

**Validates: Requirements 9.1, 9.3, 12.1**

### Property 2: Booking Idempotent Cancellation

Cancelling an already-cancelled booking has no effect on seat count and returns an error. The operation is idempotent in that repeated cancellation attempts do not change system state.

**Validates: Requirements 12.4**

### Property 3: Event Code Uniqueness

No two events can have the same event code. Create and update operations must enforce this constraint.

```
∀ event1, event2 ∈ events: event1.id ≠ event2.id → event1.eventCode ≠ event2.eventCode
```

**Validates: Requirements 4.2, 7.2**

### Property 4: Booking Ownership

A booking can only be cancelled by the user who created it. The userId on a booking record is immutable after creation.

```
∀ booking, cancelRequest: cancelRequest.userId = booking.userId ∨ reject(cancelRequest)
```

**Validates: Requirements 12.2**

### Property 5: Temporal Booking Constraint

Bookings and cancellations are only allowed before the event's dateTime. No booking or cancellation can succeed for past events.

```
∀ booking_operation: booking_operation.timestamp < event.dateTime ∨ reject(operation)
```

**Validates: Requirements 9.5, 12.3**

### Property 6: Ticket Count Bounds

For any booking, tickets must be a positive integer (≥1) not exceeding seats available at the time of booking.

```
∀ booking: 1 ≤ booking.tickets ≤ event.seatsAvailable ∧ isInteger(booking.tickets)
```

**Validates: Requirements 9.1, 9.2, 9.3, 9.4**

### Property 7: Price Calculation Invariant

Total price on a booking equals ticket price at booking time multiplied by ticket count. This price is locked at booking creation.

```
∀ booking: booking.totalPrice = eventPriceAtBookingTime × booking.tickets
```

**Validates: Requirements 9.6, 9.7**
