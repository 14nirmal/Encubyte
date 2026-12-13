import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from '../src/components/EventCard';
import { MyBookingsPage } from '../src/components/MyBookingsPage';
import { AuthPage } from '../src/components/AuthPage';
import { BookingItem, EventItem } from '../src/types';

describe('Frontend Component Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('AuthPage', () => {
    it('switches between Login and Register modes', async () => {
      const user = userEvent.setup();
      render(<AuthPage onLogin={vi.fn()} onRegister={vi.fn()} />);

      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /create account/i }));
      expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /register/i })).toBeInTheDocument();
    });
  });

  describe('EventCard', () => {
    const baseEvent: EventItem = {
      id: 'evt-1',
      eventCode: 'CONF-2027',
      name: 'Craftsmanship Conf',
      venue: 'Pune Hall',
      category: 'conference',
      dateTime: new Date(Date.now() + 5 * 86400_000).toISOString(),
      ticketPrice: 1200,
      seatsAvailable: 25,
    };

    it('enables Book button for upcoming event with available seats', async () => {
      const onBook = vi.fn();
      const user = userEvent.setup();
      render(<EventCard event={baseEvent} onBookClick={onBook} />);

      const btn = screen.getByRole('button', { name: /book/i });
      expect(btn).toBeEnabled();
      await user.click(btn);
      expect(onBook).toHaveBeenCalledWith(baseEvent);
    });

    it('disables Book button when event is sold out', () => {
      render(<EventCard event={{ ...baseEvent, seatsAvailable: 0 }} onBookClick={vi.fn()} />);
      const btn = screen.getByRole('button', { name: /sold out|book/i });
      expect(btn).toBeDisabled();
    });

    it('disables Book button when event has already started', () => {
      const pastIso = new Date(Date.now() - 3600_000).toISOString();
      render(<EventCard event={{ ...baseEvent, dateTime: pastIso }} onBookClick={vi.fn()} />);
      const btn = screen.getByRole('button', { name: /started|book/i });
      expect(btn).toBeDisabled();
    });
  });

  describe('MyBookingsPage', () => {
    it('shows Cancel button only for confirmed upcoming bookings', async () => {
      const onCancel = vi.fn().mockResolvedValue(undefined);
      const futureIso = new Date(Date.now() + 3 * 86400_000).toISOString();
      const pastIso = new Date(Date.now() - 3600_000).toISOString();

      const bookings: BookingItem[] = [
        {
          id: 'b-1',
          userId: 'u-1',
          eventId: 'e-1',
          tickets: 2,
          totalPrice: 1000,
          bookedAt: new Date().toISOString(),
          status: 'confirmed',
          event: {
            id: 'e-1',
            eventCode: 'UP-1',
            name: 'Upcoming Concert',
            venue: 'Arena',
            category: 'concert',
            dateTime: futureIso,
            ticketPrice: 500,
            seatsAvailable: 10,
          },
        },
        {
          id: 'b-2',
          userId: 'u-1',
          eventId: 'e-2',
          tickets: 1,
          totalPrice: 500,
          bookedAt: new Date().toISOString(),
          status: 'cancelled',
          event: {
            id: 'e-2',
            eventCode: 'CANC-1',
            name: 'Cancelled Show',
            venue: 'Theatre',
            category: 'theatre',
            dateTime: futureIso,
            ticketPrice: 500,
            seatsAvailable: 10,
          },
        },
        {
          id: 'b-3',
          userId: 'u-1',
          eventId: 'e-3',
          tickets: 1,
          totalPrice: 500,
          bookedAt: new Date().toISOString(),
          status: 'confirmed',
          event: {
            id: 'e-3',
            eventCode: 'PAST-1',
            name: 'Started Match',
            venue: 'Stadium',
            category: 'sports',
            dateTime: pastIso,
            ticketPrice: 500,
            seatsAvailable: 10,
          },
        },
      ];

      render(<MyBookingsPage bookings={bookings} loading={false} onCancel={onCancel} />);

      const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
      expect(cancelButtons).toHaveLength(1);
    });
  });
});
