import { useCallback, useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { api, EventPayload } from './api/client';
import { AdminPanel } from './components/AdminPanel';
import { AuthPage } from './components/AuthPage';
import { BookModal } from './components/BookModal';
import { EventCard } from './components/EventCard';
import { EventFiltersBar } from './components/EventFiltersBar';
import { MyBookingsPage } from './components/MyBookingsPage';
import { ActiveTab, Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BookingItem, EventItem, EventSearchFilters } from './types';

const INITIAL_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

function AuthenticatedShell() {
  const { user, token, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [adminEvents, setAdminEvents] = useState<EventItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [filters, setFilters] = useState<EventSearchFilters>(INITIAL_FILTERS);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  function notify(type: 'success' | 'error', text: string) {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4000);
  }

  const fetchUpcomingEvents = useCallback(
    async (activeFilters?: EventSearchFilters) => {
      if (!token) return;
      setLoadingEvents(true);
      try {
        const res = activeFilters
          ? await api.searchEvents(token, activeFilters)
          : await api.listEvents(token);
        setEvents(res.events);
      } catch (err) {
        notify('error', err instanceof Error ? err.message : 'Failed to load events');
      } finally {
        setLoadingEvents(false);
      }
    },
    [token],
  );

  const fetchAdminEvents = useCallback(async () => {
    if (!token || user?.role !== 'ADMIN') return;
    try {
      const res = await api.listEvents(token, true);
      setAdminEvents(res.events);
    } catch {
      // Handled via main toast when triggered from mutations
    }
  }, [token, user?.role]);

  const fetchBookings = useCallback(async () => {
    if (!token) return;
    setLoadingBookings(true);
    try {
      const res = await api.getMyBookings(token);
      setBookings(res.bookings);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoadingBookings(false);
    }
  }, [token]);

  useEffect(() => {
    fetchUpcomingEvents();
    fetchBookings();
    fetchAdminEvents();
  }, [fetchUpcomingEvents, fetchBookings, fetchAdminEvents]);

  async function refreshAll() {
    await Promise.all([fetchUpcomingEvents(filters), fetchBookings(), fetchAdminEvents()]);
  }

  async function handleBookConfirm(eventId: string, tickets: number) {
    if (!token) return;
    await api.bookTickets(token, eventId, tickets);
    notify('success', `Successfully booked ${tickets} ticket(s)!`);
    await refreshAll();
  }

  async function handleCancelBooking(bookingId: string) {
    if (!token) return;
    try {
      await api.cancelBooking(token, bookingId);
      notify('success', 'Booking cancelled and seats restored.');
      await refreshAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Cancellation failed');
    }
  }

  async function handleCreateEvent(payload: EventPayload) {
    if (!token) return;
    await api.createEvent(token, payload);
    notify('success', 'Event created successfully.');
    await refreshAll();
  }

  async function handleUpdateEvent(id: string, payload: Partial<EventPayload>) {
    if (!token) return;
    await api.updateEvent(token, id, payload);
    notify('success', 'Event updated successfully.');
    await refreshAll();
  }

  async function handleDeleteEvent(id: string) {
    if (!token) return;
    try {
      await api.deleteEvent(token, id);
      notify('success', 'Event deleted.');
      await refreshAll();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Delete failed');
    }
  }

  async function handleAddSeats(id: string, seats: number) {
    if (!token) return;
    await api.addSeats(token, id, seats);
    notify('success', `Added ${seats} seats.`);
    await refreshAll();
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} activeTab={activeTab} onSelectTab={setActiveTab} onLogout={logout} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {toast && (
          <div
            role="status"
            className={`mb-6 rounded-xl border px-4 py-3 text-sm font-medium shadow-sm ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {toast.text}
          </div>
        )}

        {activeTab === 'events' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Upcoming Events</h1>
              <p className="mt-1 text-sm text-slate-500">
                Search by name, venue, category, date range, or ticket price.
              </p>
            </div>

            <EventFiltersBar
              filters={filters}
              onChange={setFilters}
              onSearch={() => fetchUpcomingEvents(filters)}
              onReset={() => {
                setFilters(INITIAL_FILTERS);
                fetchUpcomingEvents();
              }}
            />

            {loadingEvents ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                Loading upcoming events...
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <CalendarDays className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-base font-semibold text-slate-800">
                  No matching upcoming events
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Try adjusting your search filters or resetting them.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((ev) => (
                  <EventCard key={ev.id} event={ev} onBookClick={setSelectedEvent} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
              <p className="mt-1 text-sm text-slate-500">
                View your confirmed and cancelled reservations. Confirmed bookings can be cancelled
                anytime before the event begins.
              </p>
            </div>
            <MyBookingsPage
              bookings={bookings}
              loading={loadingBookings}
              onCancel={handleCancelBooking}
            />
          </div>
        )}

        {activeTab === 'admin' && user.role === 'ADMIN' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Admin Studio</h1>
              <p className="mt-1 text-sm text-slate-500">
                Create, edit, delete events, and replenish seat inventory.
              </p>
            </div>
            <AdminPanel
              events={adminEvents}
              onCreateEvent={handleCreateEvent}
              onUpdateEvent={handleUpdateEvent}
              onDeleteEvent={handleDeleteEvent}
              onAddSeats={handleAddSeats}
            />
          </div>
        )}
      </main>

      {selectedEvent && (
        <BookModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}
    </div>
  );
}

function AppContent() {
  const { user, loading, login, register } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading TicketCraft...
      </div>
    );
  }

  if (!user) {
    return <AuthPage onLogin={login} onRegister={register} />;
  }

  return <AuthenticatedShell />;
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
