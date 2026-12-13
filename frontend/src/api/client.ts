import { BookingItem, EventItem, EventSearchFilters, User } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export interface AuthResponse {
  user: User;
  token: string;
}

export interface EventPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }) {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(token: string) {
    return request<{ user: User }>('/auth/me', {}, token);
  },

  listEvents(token: string, includePast = false) {
    const suffix = includePast ? '?includePast=true' : '';
    return request<{ events: EventItem[] }>(`/events${suffix}`, {}, token);
  },

  searchEvents(token: string, filters: EventSearchFilters) {
    const params = new URLSearchParams();
    if (filters.name.trim()) params.set('name', filters.name.trim());
    if (filters.venue.trim()) params.set('venue', filters.venue.trim());
    if (filters.category.trim()) params.set('category', filters.category.trim());
    if (filters.startDate) params.set('startDate', new Date(filters.startDate).toISOString());
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      params.set('endDate', end.toISOString());
    }
    if (filters.minPrice !== '') params.set('minPrice', filters.minPrice);
    if (filters.maxPrice !== '') params.set('maxPrice', filters.maxPrice);

    const qs = params.toString();
    return request<{ events: EventItem[] }>(
      qs ? `/events/search?${qs}` : '/events',
      {},
      token,
    );
  },

  createEvent(token: string, payload: EventPayload) {
    return request<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    );
  },

  updateEvent(token: string, id: string, payload: Partial<EventPayload>) {
    return request<{ event: EventItem }>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token,
    );
  },

  deleteEvent(token: string, id: string) {
    return request<{ message: string }>(`/events/${id}`, { method: 'DELETE' }, token);
  },

  bookTickets(token: string, eventId: string, tickets: number) {
    return request<{ booking: BookingItem }>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token,
    );
  },

  addSeats(token: string, eventId: string, seats: number) {
    return request<{ event: EventItem }>(
      `/events/${eventId}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token,
    );
  },

  getMyBookings(token: string) {
    return request<{ bookings: BookingItem[] }>('/bookings/me', {}, token);
  },

  cancelBooking(token: string, bookingId: string) {
    return request<{ booking: BookingItem }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token,
    );
  },
};
