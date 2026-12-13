import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/db/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

describe('Auth API & JWT Middleware', () => {
  describe('POST /api/auth/register', () => {
    it('registers a new user with hashed password and returns a JWT token', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Craft',
        email: 'alice@example.com',
        password: 'StrongPassword123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Alice Craft',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.user.passwordHash).toBeUndefined();

      const saved = await prisma.user.findUnique({ where: { email: 'alice@example.com' } });
      expect(saved).not.toBeNull();
      expect(saved!.passwordHash).not.toBe('StrongPassword123!');
      expect(await bcrypt.compare('StrongPassword123!', saved!.passwordHash)).toBe(true);
    });

    it('rejects duplicate email registration with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'alice@example.com',
        password: 'Password456!',
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists|registered/i);
    });

    it('rejects invalid input fields with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('ignores client-supplied role and always creates standard USER', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in a registered user and returns a valid JWT', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Builder',
        email: 'bob@example.com',
        password: 'SecretPass123!',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'SecretPass123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeTypeOf('string');
      expect(res.body.user).toMatchObject({
        name: 'Bob Builder',
        email: 'bob@example.com',
        role: 'USER',
      });
      expect(res.body.user.passwordHash).toBeUndefined();

      const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET!) as {
        userId: string;
        role: string;
      };
      expect(decoded.role).toBe('USER');
      expect(decoded.userId).toBe(res.body.user.id);
    });

    it('rejects invalid credentials with 401', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Builder',
        email: 'bob@example.com',
        password: 'SecretPass123!',
      });

      const badPassword = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'WrongPassword!',
      });
      expect(badPassword.status).toBe(401);

      const unknownEmail = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'SecretPass123!',
      });
      expect(unknownEmail.status).toBe(401);
    });
  });

  describe('Protected route guards', () => {
    it('returns 401 when accessing a protected route without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('returns 401 when token is malformed or invalid', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(res.status).toBe(401);
    });

    it('returns current user profile for a valid JWT', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Clara',
        email: 'clara@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({
        name: 'Clara',
        email: 'clara@example.com',
        role: 'USER',
      });
    });
  });
});
