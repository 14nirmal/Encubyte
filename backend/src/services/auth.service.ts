import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../db/prisma';
import { AppError } from '../errors/AppError';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
}

export interface AuthResult {
  user: SafeUser;
  token: string;
}

function toSafeUser(user: {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: Date;
}): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === 'ADMIN' ? 'ADMIN' : 'USER',
    createdAt: user.createdAt,
  };
}

function signToken(user: SafeUser): string {
  return jwt.sign({ userId: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

/**
 * Handles user registration, authentication, and profile retrieval.
 */
export class AuthService {
  async register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const created = await prisma.user.create({
      data: {
        name: input.name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'USER',
      },
    });

    const user = toSafeUser(created);
    return { user, token: signToken(user) };
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const found = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!found) {
      throw new AppError('Invalid email or password', 401);
    }

    const valid = await bcrypt.compare(input.password, found.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password', 401);
    }

    const user = toSafeUser(found);
    return { user, token: signToken(user) };
  }

  async getProfile(userId: string): Promise<SafeUser> {
    const found = await prisma.user.findUnique({ where: { id: userId } });
    if (!found) {
      throw new AppError('User not found', 404);
    }
    return toSafeUser(found);
  }
}

export const authService = new AuthService();
