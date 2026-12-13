import { Calendar, MapPin, Printer, QrCode, Ticket, X } from 'lucide-react';
import { BookingItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';

interface TicketPassModalProps {
  booking: BookingItem;
  onClose: () => void;
}

export function TicketPassModal({ booking, onClose }: TicketPassModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Digital Ticket Pass"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between bg-gradient-to-r from-indigo-600 to-violet-600 p-5 text-white">
          <div className="flex items-center gap-2.5">
            <Ticket className="h-6 w-6" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
                Digital Ticket Pass
              </p>
              <h2 className="text-lg font-bold">{booking.event.name}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pass dialog"
            className="rounded-lg p-1 text-indigo-100 hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between border-b border-dashed border-slate-200 pb-4">
            <div>
              <p className="text-xs text-slate-400">Event Code</p>
              <p className="font-mono text-sm font-bold text-slate-800">
                {booking.event.eventCode}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Admit</p>
              <p className="text-sm font-bold text-indigo-600">
                {booking.tickets} {booking.tickets === 1 ? 'Guest' : 'Guests'}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-sm text-slate-600">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-slate-400" />
              <span>{booking.event.venue}</span>
            </p>
            <p className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span>{formatDateTime(booking.event.dateTime)}</span>
            </p>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
            <div>
              <p className="text-xs text-slate-400">Booking Reference</p>
              <p className="font-mono text-xs font-semibold text-slate-700">{booking.id}</p>
              <p className="mt-1 text-xs text-slate-500">
                Total Paid: <strong className="text-slate-900">{formatCurrency(booking.totalPrice)}</strong>
              </p>
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700">
              <QrCode className="h-9 w-9" />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              Print Pass
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

