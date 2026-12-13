import { prisma } from '../db/prisma';
import { AppError } from '../errors/AppError';

/**
 * Handles transactional ticket booking, seat replenishment, booking queries,
 * and owner-only cancellations while preserving seat-count invariants.
 */
export class BookingService {
  async bookTickets(userId: string, eventId: string, tickets: number) {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new AppError('Number of tickets must be a whole number of at least 1', 400);
    }

    return prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) {
        throw new AppError('Event not found', 404);
      }

      if (event.dateTime <= new Date()) {
        throw new AppError('Cannot book tickets for a past or already started event', 400);
      }

      // Atomic conditional decrement prevents overselling under concurrent requests
      const decremented = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (decremented.count === 0) {
        throw new AppError('Insufficient seats available for the requested ticket count', 400);
      }

      const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice,
          status: 'confirmed',
        },
        include: { event: true },
      });
    });
  }

  async addSeats(eventId: string, seats: number) {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new AppError('Number of seats to add must be a whole number of at least 1', 400);
    }

    const existing = await prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    return prisma.event.update({
      where: { id: eventId },
      data: { seatsAvailable: { increment: seats } },
    });
  }

  async getUserBookings(userId: string) {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  }

  async cancelBooking(userId: string, bookingId: string) {
    return prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      if (booking.userId !== userId) {
        throw new AppError('You are only allowed to cancel your own bookings', 403);
      }

      if (booking.status === 'cancelled') {
        throw new AppError('Booking is already cancelled', 400);
      }

      if (booking.event.dateTime <= new Date()) {
        throw new AppError('Cannot cancel a booking after the event has started', 400);
      }

      // Atomic conditional status flip prevents duplicate seat restoration on concurrent cancels
      const updated = await tx.booking.updateMany({
        where: { id: bookingId, status: 'confirmed' },
        data: { status: 'cancelled' },
      });

      if (updated.count === 0) {
        throw new AppError('Booking is already cancelled', 400);
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: true },
      });
    });
  }
}

export const bookingService = new BookingService();
