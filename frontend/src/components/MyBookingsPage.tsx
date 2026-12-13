import { useState } from 'react';
import { Calendar, MapPin, QrCode, Ticket, XCircle } from 'lucide-react';
import { BookingItem } from '../types';
import { formatCurrency, formatDateTime, hasEventStarted } from '../utils/format';
import { TicketPassModal } from './TicketPassModal';

interface MyBookingsPageProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancel: (bookingId: string) => Promise<void>;
}

export function MyBookingsPage({ bookings, loading, onCancel }: MyBookingsPageProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [passBooking, setPassBooking] = useState<BookingItem | null>(null);

  async function handleCancel(bookingId: string) {
    setCancellingId(bookingId);
    try {
      await onCancel(bookingId);
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Loading your bookings...
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <Ticket className="mx-auto h-10 w-10 text-slate-300" />
        <h3 className="mt-3 text-base font-semibold text-slate-800">No bookings yet</h3>
        <p className="mt-1 text-sm text-slate-500">
          Browse upcoming events and reserve your first seat.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const canCancel =
          booking.status === 'confirmed' && !hasEventStarted(booking.event.dateTime);

        return (
          <div
            key={booking.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    booking.status === 'confirmed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {booking.status}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  {booking.event.eventCode}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900">{booking.event.name}</h3>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {booking.event.venue}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  {formatDateTime(booking.event.dateTime)}
                </span>
              </div>

              <p className="text-xs text-slate-400">
                Booked on {formatDateTime(booking.bookedAt)}
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:items-end">
              <div className="sm:text-right">
                <p className="text-sm font-medium text-slate-600">
                  {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                </p>
                <p className="text-xl font-bold text-slate-900">
                  {formatCurrency(booking.totalPrice)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {booking.status === 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => setPassBooking(booking)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    <QrCode className="h-4 w-4" />
                    View Pass
                  </button>
                )}
                {canCancel && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => handleCancel(booking.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                  >
                    <XCircle className="h-4 w-4" />
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {passBooking && (
        <TicketPassModal booking={passBooking} onClose={() => setPassBooking(null)} />
      )}
    </div>
  );
}
