import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { createTestUser, futureDate, pastDate } from './helpers';

describe('Events API (Protected)', () => {
  describe('POST /api/events', () => {
    it('allows Admin to create a new event', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'CONF-2027',
          name: 'Craftsmanship Summit',
          venue: 'Pune Convention Center',
          category: 'conference',
          dateTime: futureDate(30),
          ticketPrice: 1500,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONF-2027',
        name: 'Craftsmanship Summit',
        venue: 'Pune Convention Center',
        category: 'conference',
        ticketPrice: 1500,
        seatsAvailable: 100,
      });
      expect(res.body.event.id).toBeTypeOf('string');
    });

    it('forbids non-Admin users from creating events (403)', async () => {
      const { token } = await createTestUser({ role: 'USER' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'CONC-01',
          name: 'Rock Night',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 500,
          seatsAvailable: 50,
        });

      expect(res.status).toBe(403);
    });

    it('rejects duplicate eventCode with 409 and clear error', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });
      const payload = {
        eventCode: 'UNIQUE-101',
        name: 'First Event',
        venue: 'Hall A',
        category: 'theatre',
        dateTime: futureDate(15),
        ticketPrice: 300,
        seatsAvailable: 40,
      };

      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send(payload);
      expect(first.status).toBe(201);

      const duplicate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({ ...payload, name: 'Second Event' });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error).toMatch(/event code/i);
    });

    it('rejects negative ticketPrice or negative seatsAvailable (400)', async () => {
      const { token } = await createTestUser({ role: 'ADMIN' });

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${token}`)
        .send({
          eventCode: 'BAD-01',
          name: 'Invalid Event',
          venue: 'Nowhere',
          category: 'sports',
          dateTime: futureDate(5),
          ticketPrice: -10,
          seatsAvailable: -5,
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('requires authentication (401)', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('lists only upcoming events sorted chronologically', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: userToken } = await createTestUser({ role: 'USER' });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-01',
          name: 'Old Concert',
          venue: 'Old Hall',
          category: 'concert',
          dateTime: pastDate(2),
          ticketPrice: 200,
          seatsAvailable: 20,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'LATER-01',
          name: 'Later Match',
          venue: 'Stadium',
          category: 'sports',
          dateTime: futureDate(20),
          ticketPrice: 800,
          seatsAvailable: 200,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SOON-01',
          name: 'Soon Play',
          venue: 'Playhouse',
          category: 'theatre',
          dateTime: futureDate(5),
          ticketPrice: 400,
          seatsAvailable: 80,
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(2);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SOON-01',
        'LATER-01',
      ]);
    });
  });

  describe('GET /api/events/search', () => {
    it('filters upcoming events by name, venue, category, date range, and price range', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: userToken } = await createTestUser({ role: 'USER' });

      const events = [
        {
          eventCode: 'SRCH-1',
          name: 'Indie Jazz Night',
          venue: 'Blue Note Pune',
          category: 'concert',
          dateTime: futureDate(5),
          ticketPrice: 600,
          seatsAvailable: 50,
        },
        {
          eventCode: 'SRCH-2',
          name: 'React Conf India',
          venue: 'Ahmedabad Expo',
          category: 'conference',
          dateTime: futureDate(15),
          ticketPrice: 2500,
          seatsAvailable: 120,
        },
        {
          eventCode: 'SRCH-3',
          name: 'Classical Theatre Gala',
          venue: 'Blue Note Mumbai',
          category: 'theatre',
          dateTime: futureDate(25),
          ticketPrice: 1200,
          seatsAvailable: 60,
        },
      ];

      for (const ev of events) {
        await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(ev);
      }

      const byName = await request(app)
        .get('/api/events/search?name=jazz')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['SRCH-1']);

      const byVenueAndCategory = await request(app)
        .get('/api/events/search?venue=blue%20note&category=theatre')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenueAndCategory.status).toBe(200);
      expect(byVenueAndCategory.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SRCH-3',
      ]);

      const byPriceRange = await request(app)
        .get('/api/events/search?minPrice=1000&maxPrice=2600')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPriceRange.status).toBe(200);
      expect(byPriceRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SRCH-2',
        'SRCH-3',
      ]);

      const byDateRange = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(futureDate(10))}&endDate=${encodeURIComponent(futureDate(20))}`,
        )
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SRCH-2',
      ]);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows Admin to update an event and keeps own eventCode valid', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });

      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-01',
          name: 'Draft Name',
          venue: 'Venue 1',
          category: 'concert',
          dateTime: futureDate(10),
          ticketPrice: 500,
          seatsAvailable: 30,
        });

      const eventId = created.body.event.id;
      const updated = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-01',
          name: 'Updated Concert Name',
          ticketPrice: 750,
        });

      expect(updated.status).toBe(200);
      expect(updated.body.event.name).toBe('Updated Concert Name');
      expect(updated.body.event.ticketPrice).toBe(750);
    });

    it('rejects updating eventCode to another existing eventCode (409)', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CODE-A',
          name: 'Event A',
          venue: 'Venue A',
          category: 'sports',
          dateTime: futureDate(8),
          ticketPrice: 200,
          seatsAvailable: 20,
        });

      const eventB = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CODE-B',
          name: 'Event B',
          venue: 'Venue B',
          category: 'sports',
          dateTime: futureDate(9),
          ticketPrice: 200,
          seatsAvailable: 20,
        });

      const res = await request(app)
        .put(`/api/events/${eventB.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'CODE-A' });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/event code/i);
    });

    it('allows Admin to delete an event and blocks non-Admin', async () => {
      const { token: adminToken } = await createTestUser({ role: 'ADMIN' });
      const { token: userToken } = await createTestUser({ role: 'USER' });

      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-01',
          name: 'To Be Deleted',
          venue: 'Hall Z',
          category: 'theatre',
          dateTime: futureDate(12),
          ticketPrice: 400,
          seatsAvailable: 10,
        });

      const eventId = created.body.event.id;

      const userAttempt = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userAttempt.status).toBe(403);

      const adminDelete = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminDelete.status).toBe(200);

      const listAfter = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listAfter.body.events).toHaveLength(0);
    });
  });
});
