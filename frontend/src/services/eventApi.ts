import { api } from './api';

/**
 * Event entity returned from the API
 */
export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: 'concert' | 'conference' | 'sports' | 'theatre';
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Request payload for creating a new event
 */
export interface CreateEventRequest {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

/**
 * Search parameters for filtering events
 */
export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
}

/**
 * Event API service
 * Provides type-safe methods for event-related API calls
 */
export const eventApi = {
  /**
   * Get all upcoming events
   * @returns Promise with array of events
   */
  getAll: () => api.get<{ data: Event[] }>('/events'),

  /**
   * Search events with filters
   * @param params - Search parameters (name, venue, category, date range, price range)
   * @returns Promise with array of matching events
   */
  search: (params: EventSearchParams) => {
    // Filter out undefined values before creating URLSearchParams
    const filteredParams = Object.entries(params)
      .filter(([_, value]) => value !== undefined && value !== '')
      .reduce((acc, [key, value]) => ({ ...acc, [key]: String(value) }), {});
    
    const queryString = new URLSearchParams(filteredParams).toString();
    return api.get<{ data: Event[] }>(`/events/search${queryString ? '?' + queryString : ''}`);
  },

  /**
   * Create a new event (admin only)
   * @param data - Event details
   * @returns Promise with created event
   */
  create: (data: CreateEventRequest) => api.post<{ data: Event }>('/events', data),

  /**
   * Update an existing event (admin only)
   * @param id - Event ID
   * @param data - Partial event data to update
   * @returns Promise with updated event
   */
  update: (id: string, data: Partial<CreateEventRequest>) => 
    api.put<{ data: Event }>(`/events/${id}`, data),

  /**
   * Delete an event (admin only)
   * @param id - Event ID
   * @returns Promise with deletion result
   */
  delete: (id: string) => api.delete(`/events/${id}`),

  /**
   * Add seats to an event (admin only)
   * @param id - Event ID
   * @param seats - Number of seats to add
   * @returns Promise with updated event
   */
  addSeats: (id: string, seats: number) => 
    api.post<{ data: Event }>(`/events/${id}/add-seats`, { seats }),
};
