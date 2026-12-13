/**
 * TypeScript interfaces and types for the Event Ticket Booking System
 * 
 * This module defines all data models matching the database schema
 * as well as application-level types for API requests and responses.
 */

// =============================================================================
// User Types
// =============================================================================

/**
 * User role type - matches the user_role PostgreSQL enum
 * - 'user': Regular user who can browse events and book tickets
 * - 'admin': Administrator with elevated privileges to manage events
 */
export type UserRole = 'user' | 'admin';

/**
 * Base User interface representing the public user data
 * This is the data structure returned to clients (excludes password)
 */
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * User interface including password hash for internal use
 * Used by repositories and services that need to work with authentication
 */
export interface UserWithPassword extends User {
  passwordHash: string;
}

/**
 * Data required to create a new user in the database
 */
export interface CreateUserData {
  email: string;
  passwordHash: string;
  name: string;
  role?: UserRole;
}

// =============================================================================
// Event Types
// =============================================================================

/**
 * Event category type - matches the event_category PostgreSQL enum
 * Categorizes events into distinct types for filtering and organization
 */
export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre';

/**
 * Event interface representing a bookable event
 * Maps to the events database table
 */
export interface Event {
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

/**
 * Data required to create a new event in the database
 */
export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

/**
 * Data for updating an existing event
 * All fields are optional to allow partial updates
 */
export interface UpdateEventData {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

/**
 * Search criteria for filtering events
 * Supports multiple optional filters that combine with AND logic
 */
export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  startDate?: Date | string;
  endDate?: Date | string;
  minPrice?: number;
  maxPrice?: number;
}

// =============================================================================
// Booking Types
// =============================================================================

/**
 * Booking status type - matches the booking_status PostgreSQL enum
 * - 'confirmed': Active booking
 * - 'cancelled': Booking has been cancelled, tickets returned to event
 */
export type BookingStatus = 'confirmed' | 'cancelled';

/**
 * Booking interface representing a user's ticket purchase
 * Maps to the bookings database table
 */
export interface Booking {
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

/**
 * Booking with associated event details
 * Used when displaying user bookings with event information
 */
export interface BookingWithEvent extends Booking {
  event: Event;
}

/**
 * Data required to create a new booking in the database
 */
export interface CreateBookingData {
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status?: BookingStatus;
}

// =============================================================================
// DTO Types (Data Transfer Objects for API)
// =============================================================================

/**
 * DTO for user registration requests
 */
export interface RegisterDTO {
  email: string;
  password: string;
  name: string;
}

/**
 * DTO for user login requests
 */
export interface LoginDTO {
  email: string;
  password: string;
}

/**
 * DTO for successful authentication response
 * Contains JWT token and user details (without password)
 */
export interface AuthResponse {
  token: string;
  user: Omit<User, 'passwordHash'>;
}

/**
 * DTO for user response (registration, profile)
 * Returns user data without sensitive information
 */
export interface UserResponse {
  user: Omit<User, 'passwordHash'>;
}

/**
 * DTO for event creation requests
 */
export interface CreateEventDTO {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  dateTime: string; // ISO date string from API
  ticketPrice: number;
  seatsAvailable: number;
}

/**
 * DTO for event update requests
 * All fields optional to support partial updates
 */
export interface UpdateEventDTO {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  dateTime?: string; // ISO date string from API
  ticketPrice?: number;
  seatsAvailable?: number;
}

/**
 * DTO for event search requests
 */
export interface EventSearchDTO {
  name?: string;
  venue?: string;
  category?: EventCategory;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * DTO for ticket booking requests
 */
export interface BookTicketsDTO {
  tickets: number;
}

/**
 * DTO for adding seats to an event
 */
export interface AddSeatsDTO {
  seats: number;
}

// =============================================================================
// API Response Types
// =============================================================================

/**
 * Standard success response wrapper
 */
export interface SuccessResponse<T> {
  data: T;
  message?: string;
}

/**
 * Standard error response format
 */
export interface ErrorResponse {
  error: {
    code: string;
    message: string;
  };
}

/**
 * Paginated response wrapper for list endpoints
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  message?: string;
}

// =============================================================================
// Specific API Response Types
// =============================================================================

/**
 * Response type for single event endpoints
 */
export type EventResponse = SuccessResponse<Event>;

/**
 * Response type for event list endpoints
 */
export type EventListResponse = SuccessResponse<Event[]>;

/**
 * Response type for single booking endpoints
 */
export type BookingResponse = SuccessResponse<Booking>;

/**
 * Response type for booking list endpoints (includes event details)
 */
export type BookingListResponse = SuccessResponse<BookingWithEvent[]>;

/**
 * Response type for cancel booking endpoint
 */
export type CancelBookingResponse = SuccessResponse<Booking>;

/**
 * Response type for adding seats endpoint
 */
export type AddSeatsResponse = SuccessResponse<Event>;

// =============================================================================
// Database Row Types (for mapping PostgreSQL results)
// =============================================================================

/**
 * Raw user row from PostgreSQL query results
 * Maps snake_case column names to their values
 */
export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

/**
 * Raw event row from PostgreSQL query results
 */
export interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: EventCategory;
  date_time: Date;
  ticket_price: string | number; // DECIMAL comes as string from pg
  seats_available: number;
  created_at: Date;
  updated_at: Date;
}

/**
 * Raw booking row from PostgreSQL query results
 */
export interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: string | number; // DECIMAL comes as string from pg
  status: BookingStatus;
  booking_date: Date;
  created_at: Date;
  updated_at: Date;
}

/**
 * Booking row with joined event data
 */
export interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: EventCategory;
  date_time: Date;
  ticket_price: string | number;
  seats_available: number;
  event_created_at: Date;
  event_updated_at: Date;
}

// =============================================================================
// Mapper Utilities
// =============================================================================

/**
 * Maps a database user row to a User object
 */
export function mapUserRowToUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Maps a database user row to a UserWithPassword object
 */
export function mapUserRowToUserWithPassword(row: UserRow): UserWithPassword {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Maps a database event row to an Event object
 */
export function mapEventRowToEvent(row: EventRow): Event {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: typeof row.ticket_price === 'string' 
      ? parseFloat(row.ticket_price) 
      : row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Maps a database booking row to a Booking object
 */
export function mapBookingRowToBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: typeof row.total_price === 'string' 
      ? parseFloat(row.total_price) 
      : row.total_price,
    status: row.status,
    bookingDate: row.booking_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Maps a database booking row with joined event data to a BookingWithEvent object
 */
export function mapBookingWithEventRowToBookingWithEvent(row: BookingWithEventRow): BookingWithEvent {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: typeof row.total_price === 'string' 
      ? parseFloat(row.total_price) 
      : row.total_price,
    status: row.status,
    bookingDate: row.booking_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    event: {
      id: row.event_id,
      eventCode: row.event_code,
      name: row.event_name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: typeof row.ticket_price === 'string' 
        ? parseFloat(row.ticket_price) 
        : row.ticket_price,
      seatsAvailable: row.seats_available,
      createdAt: row.event_created_at,
      updatedAt: row.event_updated_at,
    },
  };
}
