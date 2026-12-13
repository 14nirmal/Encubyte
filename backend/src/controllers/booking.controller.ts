import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth';
import { bookingService } from '../services/booking.service';
import { asyncHandler } from '../utils/asyncHandler';

const bookTicketsSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'tickets must be a whole number' })
    .int('tickets must be a whole number')
    .min(1, 'tickets must be at least 1'),
});

const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'seats must be a whole number' })
    .int('seats must be a whole number')
    .min(1, 'seats must be at least 1'),
});

export const bookTickets = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const { tickets } = bookTicketsSchema.parse(req.body);
  const booking = await bookingService.bookTickets(req.user!.userId, String(req.params.id), tickets);
  res.status(201).json({ booking });
});

export const addSeats = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const { seats } = addSeatsSchema.parse(req.body);
  const event = await bookingService.addSeats(String(req.params.id), seats);
  res.status(200).json({ event });
});

export const getMyBookings = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const bookings = await bookingService.getUserBookings(req.user!.userId);
  res.status(200).json({ bookings });
});

export const cancelBooking = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const booking = await bookingService.cancelBooking(req.user!.userId, String(req.params.id));
  res.status(200).json({ booking });
});
