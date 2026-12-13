import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';

describe('API Documentation & Health Endpoints', () => {
  it('returns service status at GET / and GET /api/health', async () => {
    const root = await request(app).get('/');
    expect(root.status).toBe(200);
    expect(root.body.status).toBe('ok');

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
  });

  it('serves OpenAPI 3.0 specification at GET /api/docs.json', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths['/api/auth/register']).toBeDefined();
    expect(res.body.paths['/api/events']).toBeDefined();
    expect(res.body.paths['/api/events/{id}/book']).toBeDefined();
    expect(res.body.paths['/api/bookings/{id}/cancel']).toBeDefined();
  });

  it('serves interactive Swagger UI HTML at GET /api/docs', async () => {
    const res = await request(app).get('/api/docs');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('SwaggerUIBundle');
    expect(res.text).toContain('/api/docs.json');
  });
});

