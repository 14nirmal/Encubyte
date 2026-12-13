import { Response } from 'express';
import { z } from 'zod';
import { AppError } from '../errors/AppError';
import { AuthenticatedRequest } from '../middleware/auth';
import { eventService } from '../services/event.service';
import { asyncHandler } from '../utils/asyncHandler';

const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'Event code is required').max(50),
  name: z.string().trim().min(1, 'Event name is required').max(150),
  venue: z.string().trim().min(1, 'Venue is required').max(150),
  category: z.string().trim().min(1, 'Category is required').max(60),
  dateTime: z.coerce.date({ invalid_type_error: 'Valid dateTime is required' }),
  ticketPrice: z.number().nonnegative('Ticket price cannot be negative'),
  seatsAvailable: z.number().int('Seats must be a whole number').nonnegative('Seats cannot be negative'),
});

const updateEventSchema = createEventSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided for update',
);

const searchQuerySchema = z.object({
  name: z.string().optional(),
  venue: z.string().optional(),
  category: z.string().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  includePast: z.enum(['true', 'false']).optional(),
});

export const createEvent = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const payload = createEventSchema.parse(req.body);
  const event = await eventService.create(payload);
  res.status(201).json({ event });
});

export const listEvents = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const includePast = req.query.includePast === 'true' && req.user?.role === 'ADMIN';
  const events = await eventService.list({ includePast });
  res.status(200).json({ events });
});

export const searchEvents = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const parsed = searchQuerySchema.parse(req.query);
  if (
    parsed.minPrice !== undefined &&
    parsed.maxPrice !== undefined &&
    parsed.minPrice > parsed.maxPrice
  ) {
    throw new AppError('minPrice cannot exceed maxPrice', 400);
  }
  if (parsed.startDate && parsed.endDate && parsed.startDate > parsed.endDate) {
    throw new AppError('startDate cannot be after endDate', 400);
  }

  const events = await eventService.search({
    name: parsed.name,
    venue: parsed.venue,
    category: parsed.category,
    startDate: parsed.startDate,
    endDate: parsed.endDate,
    minPrice: parsed.minPrice,
    maxPrice: parsed.maxPrice,
    includePast: parsed.includePast === 'true' && req.user?.role === 'ADMIN',
  });
  res.status(200).json({ events });
});

export const updateEvent = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const payload = updateEventSchema.parse(req.body);
  const event = await eventService.update(String(req.params.id), payload);
  res.status(200).json({ event });
});

export const deleteEvent = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  await eventService.remove(String(req.params.id));
  res.status(200).json({ message: 'Event deleted successfully' });
});
