import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from '../src/components/EventCard';
import { MyBookingsPage } from '../src/components/MyBookingsPage';
import { AuthPage } from '../src/components/AuthPage';
import { AdminPanel } from '../src/components/AdminPanel';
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

      await user.click(screen.getByRole('tab', { name: /create account/i }));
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

    it('opens Digital Ticket Pass modal when clicking View Pass on confirmed booking', async () => {
      const user = userEvent.setup();
      const futureIso = new Date(Date.now() + 3 * 86400_000).toISOString();
      const bookings: BookingItem[] = [
        {
          id: 'booking-xyz-99',
          userId: 'u-1',
          eventId: 'e-1',
          tickets: 2,
          totalPrice: 1000,
          bookedAt: new Date().toISOString(),
          status: 'confirmed',
          event: {
            id: 'e-1',
            eventCode: 'PASS-101',
            name: 'Indie Gala',
            venue: 'Royal Hall',
            category: 'concert',
            dateTime: futureIso,
            ticketPrice: 500,
            seatsAvailable: 10,
          },
        },
        {
          id: 'booking-canc-1',
          userId: 'u-1',
          eventId: 'e-2',
          tickets: 1,
          totalPrice: 500,
          bookedAt: new Date().toISOString(),
          status: 'cancelled',
          event: {
            id: 'e-2',
            eventCode: 'CANC-2',
            name: 'Cancelled Show',
            venue: 'Theatre',
            category: 'theatre',
            dateTime: futureIso,
            ticketPrice: 500,
            seatsAvailable: 10,
          },
        },
      ];

      render(<MyBookingsPage bookings={bookings} loading={false} onCancel={vi.fn()} />);

      const passButtons = screen.getAllByRole('button', { name: /view pass/i });
      expect(passButtons).toHaveLength(1);

      await user.click(passButtons[0]);
      expect(screen.getByRole('dialog', { name: /digital ticket pass/i })).toBeInTheDocument();
      expect(screen.getByText(/booking-xyz-99/i)).toBeInTheDocument();
    });
  });

  describe('AdminPanel KPIs', () => {
    it('renders inventory summary metrics from events list', () => {
      const events: EventItem[] = [
        {
          id: 'e-1',
          eventCode: 'KPI-1',
          name: 'Event 1',
          venue: 'Hall 1',
          category: 'conference',
          dateTime: new Date(Date.now() + 86400_000).toISOString(),
          ticketPrice: 1000,
          seatsAvailable: 50,
        },
        {
          id: 'e-2',
          eventCode: 'KPI-2',
          name: 'Event 2',
          venue: 'Hall 2',
          category: 'concert',
          dateTime: new Date(Date.now() + 2 * 86400_000).toISOString(),
          ticketPrice: 500,
          seatsAvailable: 0,
        },
      ];

      render(
        <AdminPanel
          events={events}
          onCreateEvent={vi.fn()}
          onUpdateEvent={vi.fn()}
          onDeleteEvent={vi.fn()}
          onAddSeats={vi.fn()}
        />,
      );

      expect(screen.getByText('Total Events')).toBeInTheDocument();
      expect(screen.getByText('Open Seats')).toBeInTheDocument();
      expect(screen.getByText('Sold Out')).toBeInTheDocument();
      expect(screen.getByTestId('kpi-total-events')).toHaveTextContent('2');
      expect(screen.getByTestId('kpi-open-seats')).toHaveTextContent('50');
      expect(screen.getByTestId('kpi-sold-out')).toHaveTextContent('1');
    });
  });
});
