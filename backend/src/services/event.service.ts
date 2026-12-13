import { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma';
import { AppError } from '../errors/AppError';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export interface SearchEventsQuery {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

/**
 * Encapsulates business logic for event creation, querying, updating, and deletion.
 */
export class EventService {
  async create(input: CreateEventInput) {
    const eventCode = input.eventCode.trim();
    const existing = await prisma.event.findUnique({ where: { eventCode } });
    if (existing) {
      throw new AppError(`An event with event code "${eventCode}" already exists`, 409);
    }

    return prisma.event.create({
      data: {
        eventCode,
        name: input.name.trim(),
        venue: input.venue.trim(),
        category: input.category.trim().toLowerCase(),
        dateTime: input.dateTime,
        ticketPrice: input.ticketPrice,
        seatsAvailable: input.seatsAvailable,
      },
    });
  }

  async list(options?: { includePast?: boolean }) {
    const where: Prisma.EventWhereInput = options?.includePast
      ? {}
      : { dateTime: { gt: new Date() } };

    return prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
  }

  async search(query: SearchEventsQuery) {
    const where: Prisma.EventWhereInput = {};

    const dateFilter: Prisma.DateTimeFilter = {};
    if (!query.includePast) {
      dateFilter.gt = new Date();
    }
    if (query.startDate) {
      dateFilter.gte =
        dateFilter.gt && query.startDate < dateFilter.gt ? dateFilter.gt : query.startDate;
    }
    if (query.endDate) {
      dateFilter.lte = query.endDate;
    }
    if (Object.keys(dateFilter).length > 0) {
      where.dateTime = dateFilter;
    }

    if (query.name) {
      where.name = { contains: query.name.trim() };
    }
    if (query.venue) {
      where.venue = { contains: query.venue.trim() };
    }
    if (query.category) {
      where.category = query.category.trim().toLowerCase();
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }

    return prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
  }

  async update(id: string, input: UpdateEventInput) {
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    const nextCode = input.eventCode?.trim();
    if (nextCode && nextCode !== existing.eventCode) {
      const collision = await prisma.event.findUnique({ where: { eventCode: nextCode } });
      if (collision) {
        throw new AppError(`An event with event code "${nextCode}" already exists`, 409);
      }
    }

    return prisma.event.update({
      where: { id },
      data: {
        ...(nextCode !== undefined ? { eventCode: nextCode } : {}),
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
        ...(input.category !== undefined ? { category: input.category.trim().toLowerCase() } : {}),
        ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
        ...(input.ticketPrice !== undefined ? { ticketPrice: input.ticketPrice } : {}),
        ...(input.seatsAvailable !== undefined ? { seatsAvailable: input.seatsAvailable } : {}),
      },
    });
  }

  async remove(id: string) {
    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Event not found', 404);
    }

    await prisma.event.delete({ where: { id } });
  }
}

export const eventService = new EventService();
