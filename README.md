# Event Ticket Booking System

A full-stack web application for browsing, searching, and booking event tickets. Built with Test-Driven Development (TDD) principles.

## Features

### User Features
- **User Registration & Login** - Secure authentication with JWT tokens
- **Browse Events** - View all upcoming events with details
- **Search & Filter** - Find events by name, venue, category, date range, or price range
- **Book Tickets** - Purchase tickets for events with real-time seat availability
- **My Bookings** - View booking history and manage reservations
- **Cancel Bookings** - Cancel confirmed bookings before event starts (seats returned to pool)

### Admin Features
- **Event Management** - Create, update, and delete events
- **Add Seats** - Increase event capacity as needed
- **Bootstrap Admin** - First admin can register without authentication

## Tech Stack

### Backend
- **Runtime**: Node.js (v18+)
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcrypt
- **Testing**: Jest + Supertest
- **Property-Based Testing**: fast-check

### Frontend
- **Framework**: React 18
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **Routing**: React Router v6
- **HTTP Client**: Axios
- **Testing**: Vitest + React Testing Library

## Prerequisites

- **Node.js** v18 or higher
- **PostgreSQL** v14 or higher
- **npm** (comes with Node.js) or **yarn**

## Project Structure

```
event-ticket-booking-system/
├── backend/
│   ├── src/
│   │   ├── config/           # Database and app configuration
│   │   ├── controllers/      # Route handlers
│   │   ├── middleware/       # Auth, validation, error handling
│   │   ├── models/           # TypeScript interfaces
│   │   ├── repositories/     # Data access layer
│   │   ├── routes/           # Express route definitions
│   │   ├── services/         # Business logic
│   │   ├── utils/            # Utilities (JWT, password hashing)
│   │   ├── app.ts            # Express app setup
│   │   └── server.ts         # Server entry point
│   ├── migrations/           # Database migrations
│   └── tests/                # Integration tests
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── context/          # React context (Auth)
│   │   ├── hooks/            # Custom React hooks
│   │   ├── pages/            # Page components
│   │   ├── services/         # API client services
│   │   ├── types/            # TypeScript types
│   │   └── utils/            # Frontend utilities
│   └── public/
├── prompts/                  # AI chat history
└── README.md
```

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd event-ticket-booking-system
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory (copy from `.env.example`):

```bash
# .env
NODE_ENV=development
PORT=3000

# Database - PostgreSQL connection
DATABASE_URL=postgresql://postgres:password@localhost:5432/event_booking

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=24h

# CORS - Frontend URL
CORS_ORIGIN=http://localhost:5173
```

Create the database and run migrations:

```bash
# Create database in PostgreSQL
psql -U postgres -c "CREATE DATABASE event_booking;"

# Run migrations
npm run migrate
```

Start the backend server:

```bash
# Development mode (with hot reload)
npm run dev

# Production mode
npm run build
npm start
```

The backend will be running at `http://localhost:3000`

### 3. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file in the frontend directory:

```bash
# .env
VITE_API_URL=http://localhost:3000/api
```

Start the frontend development server:

```bash
npm run dev
```

The frontend will be running at `http://localhost:5173`

### 4. Create Initial Admin User

Since the system uses a bootstrap mechanism, the first admin can be registered without authentication:

```bash
curl -X POST http://localhost:3000/api/auth/register-admin \
  -H "Content-Type: application/json" \
  -d '{"name": "Admin User", "email": "admin@example.com", "password": "password123"}'
```

Or register through the UI by visiting `/register` and then calling the admin endpoint.

## Running Tests

### Backend Tests

```bash
cd backend

# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

### Frontend Tests

```bash
cd frontend

# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

## API Endpoints

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | No | Register a new user |
| POST | `/api/auth/login` | No | Login and receive JWT token |
| POST | `/api/auth/register-admin` | Yes* | Register admin user |

*Bootstrap mode: No auth required when no admins exist

### Events

| Method | Endpoint | Auth | Admin | Description |
|--------|----------|------|-------|-------------|
| GET | `/api/events` | Yes | No | List all upcoming events |
| GET | `/api/events/search` | Yes | No | Search events with filters |
| POST | `/api/events` | Yes | Yes | Create a new event |
| PUT | `/api/events/:id` | Yes | Yes | Update an event |
| DELETE | `/api/events/:id` | Yes | Yes | Delete an event |
| POST | `/api/events/:id/add-seats` | Yes | Yes | Add seats to an event |
| POST | `/api/events/:id/book` | Yes | No | Book tickets for an event |

### Bookings

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/bookings/me` | Yes | Get current user's bookings |
| POST | `/api/bookings/:id/cancel` | Yes | Cancel a booking |

### Search Query Parameters

The `/api/events/search` endpoint supports:

- `name` - Filter by event name (case-insensitive, partial match)
- `venue` - Filter by venue
- `category` - Filter by category (concert, conference, sports, theatre)
- `startDate` - Filter events on or after this date (ISO format)
- `endDate` - Filter events on or before this date (ISO format)
- `minPrice` - Minimum ticket price
- `maxPrice` - Maximum ticket price

## Event Categories

The system supports four event categories:
- `concert`
- `conference`
- `sports`
- `theatre`

## Database Schema

### Users Table
- `id` (UUID, Primary Key)
- `email` (VARCHAR, Unique)
- `password_hash` (VARCHAR)
- `name` (VARCHAR)
- `role` ('user' | 'admin')
- `created_at`, `updated_at` (TIMESTAMP)

### Events Table
- `id` (UUID, Primary Key)
- `event_code` (VARCHAR, Unique)
- `name` (VARCHAR)
- `venue` (VARCHAR)
- `category` (ENUM)
- `date_time` (TIMESTAMP)
- `ticket_price` (DECIMAL)
- `seats_available` (INTEGER)
- `created_at`, `updated_at` (TIMESTAMP)

### Bookings Table
- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key → Users)
- `event_id` (UUID, Foreign Key → Events)
- `tickets` (INTEGER)
- `total_price` (DECIMAL)
- `status` ('confirmed' | 'cancelled')
- `booking_date` (TIMESTAMP)
- `created_at`, `updated_at` (TIMESTAMP)

## Available Scripts

### Backend

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Run compiled production server |
| `npm test` | Run test suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run migrate` | Run database migrations |
| `npm run migrate:rollback` | Rollback last migration |
| `npm run migrate:status` | Check migration status |

### Frontend

| Script | Description |
|--------|-------------|
| `npm run dev` | Start Vite development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm test` | Run test suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage report |

## Screenshots

> **Note**: Screenshots of the application should be added here showing:
> - Login/Registration pages
> - Event dashboard with search filters
> - Booking modal
> - My Bookings page
> - Admin event management interface

<!-- 
Add screenshots here:
![Login Page](./screenshots/login.png)
![Dashboard](./screenshots/dashboard.png)
![Booking Modal](./screenshots/booking-modal.png)
![My Bookings](./screenshots/my-bookings.png)
![Admin Panel](./screenshots/admin-panel.png)
-->

## Environment Variables

### Backend (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | Server port | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | - |
| `JWT_SECRET` | Secret key for JWT signing | - |
| `JWT_EXPIRES_IN` | Token expiration time | `24h` |
| `CORS_ORIGIN` | Allowed CORS origin | `http://localhost:5173` |

### Frontend (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:3000/api` |

## Testing Strategy

This project follows Test-Driven Development (TDD) with:

- **Unit Tests**: Testing individual functions, services, and utilities
- **Integration Tests**: Testing API endpoints with database interactions
- **Property-Based Tests**: Testing business invariants (seat consistency, price calculations)
- **Component Tests**: Testing React components with user interactions

### Key Properties Tested

1. **Seat Consistency** - Total seats = available + booked (confirmed)
2. **Booking Ownership** - Users can only cancel their own bookings
3. **Temporal Constraints** - No bookings/cancellations for past events
4. **Event Code Uniqueness** - No duplicate event codes
5. **Price Calculation** - Total = ticket price × quantity

## My AI Usage

<!-- This section will be completed in task 12.4 -->

## License

MIT
