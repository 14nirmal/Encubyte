import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/db/prisma';
import { createTestUser, futureDate, pastDate } from './helpers';

async function seedEvent(adminToken: string, overrides?: Partial<{
  eventCode: string;
  name: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}>) {
  const res = await request(app)
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      eventCode: overrides?.eventCode ?? `EVT-${Math.random().toString(36).slice(2, 7)}`,
      name: overrides?.name ?? 'Symphony Live',
      venue: 'Grand Opera House',
      category: 'concert',
      dateTime: overrides?.dateTime ?? futureDate(10),
      ticketPrice: overrides?.ticketPrice ?? 500,
      seatsAvailable: overrides?.seatsAvailable ?? 20,
    });
  return res.body.event;
}

describe('Bookings & Seat Management API (Protected)', () => {
  describe('POST /api/events/:id/book', () => {
    it('books tickets, decreases seatsAvailable, and snapshots totalPrice', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { user, token: userToken } = await createTestUser({ role: 'USER' });
      const event = await seedEvent(adminToken, { ticketPrice: 450, seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking).toMatchObject({
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        totalPrice: 1350,
        status: 'confirmed',
      });
      expect(res.body.booking.bookedAt).toBeDefined();

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent!.seatsAvailable).toBe(7);

      // Updating event ticketPrice later must NOT alter historical booking totalPrice
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 900 });

      const storedBooking = await prisma.booking.findUnique({
        where: { id: res.body.booking.id },
      });
      expect(storedBooking!.totalPrice).toBe(1350);
    });

    it('rejects non-integer, zero, or negative ticket counts without changing seats', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: userToken } = await createTestUser({ role: 'USER' });
      const event = await seedEvent(adminToken, { seatsAvailable: 10 });

      for (const badTickets of [0, -2, 1.5, '2']) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
      }

      const after = await prisma.event.findUnique({ where: { id: event.id } });
      expect(after!.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seatsAvailable without changing seats', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: userToken } = await createTestUser({ role: 'USER' });
      const event = await seedEvent(adminToken, { seatsAvailable: 4 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/seats|available/i);

      const after = await prisma.event.findUnique({ where: { id: event.id } });
      expect(after!.seatsAvailable).toBe(4);
    });

    it('rejects booking a past event', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: userToken } = await createTestUser({ role: 'USER' });
      const pastEvent = await seedEvent(adminToken, {
        dateTime: pastDate(1),
        seatsAvailable: 10,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: user1Token } = await createTestUser({ role: 'USER' });
      const { token: user2Token } = await createTestUser({ role: 'USER' });
      const event = await seedEvent(adminToken, { seatsAvailable: 3 });

      const [r1, r2] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user1Token}`)
          .send({ tickets: 2 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${user2Token}`)
          .send({ tickets: 2 }),
      ]);

      const statuses = [r1.status, r2.status].sort();
      expect(statuses).toEqual([201, 400]);

      const after = await prisma.event.findUnique({ where: { id: event.id } });
      expect(after!.seatsAvailable).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows Admin to add seats to an event and forbids non-Admin', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: userToken } = await createTestUser({ role: 'USER' });
      const event = await seedEvent(adminToken, { seatsAvailable: 10 });

      const userRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(userRes.status).toBe(403);

      const adminRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.event.seatsAvailable).toBe(60);
    });

    it('rejects non-positive or non-integer seat additions (400)', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const event = await seedEvent(adminToken, { seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings with event details', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: user1Token } = await createTestUser({ role: 'USER' });
      const { token: user2Token } = await createTestUser({ role: 'USER' });
      const event = await seedEvent(adminToken, { name: 'Jazz Night', seatsAvailable: 20 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user2Token}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(1);
      expect(res.body.bookings[0]).toMatchObject({
        tickets: 2,
        status: 'confirmed',
      });
      expect(res.body.bookings[0].event.name).toBe('Jazz Night');
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels booking, restores seats, and rejects cancelling twice', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: userToken } = await createTestUser({ role: 'USER' });
      const event = await seedEvent(adminToken, { seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const eventAfterCancel = await prisma.event.findUnique({ where: { id: event.id } });
      expect(eventAfterCancel!.seatsAvailable).toBe(10);

      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(secondCancel.status).toBe(400);
      expect(secondCancel.body.error).toMatch(/already cancelled/i);

      const eventAfterSecond = await prisma.event.findUnique({ where: { id: event.id } });
      expect(eventAfterSecond!.seatsAvailable).toBe(10);
    });

    it('forbids another user from cancelling someone else booking (403)', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: ownerToken } = await createTestUser({ role: 'USER' });
      const { token: otherToken } = await createTestUser({ role: 'USER' });
      const event = await seedEvent(adminToken, { seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ tickets: 2 });

      const res = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${otherToken}`);

      expect(res.status).toBe(403);
    });

    it('rejects cancelling a booking after the event has already started', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: userToken } = await createTestUser({ role: 'USER' });
      const event = await seedEvent(adminToken, { dateTime: futureDate(5), seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      // Simulate time passing so the event has started
      await prisma.event.update({
        where: { id: event.id },
        data: { dateTime: new Date(Date.now() - 60 * 1000) },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error).toMatch(/started|past/i);
    });
  });
});
