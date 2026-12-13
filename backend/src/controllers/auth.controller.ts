import { Response } from 'express';
import { z } from 'zod';
import { AuthenticatedRequest } from '../middleware/auth';
import { authService } from '../services/auth.service';
import { asyncHandler } from '../utils/asyncHandler';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const register = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const payload = registerSchema.parse(req.body);
  const result = await authService.register(payload);
  res.status(201).json(result);
});

export const login = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const payload = loginSchema.parse(req.body);
  const result = await authService.login(payload);
  res.status(200).json(result);
});

export const getMe = asyncHandler<AuthenticatedRequest>(async (req, res: Response) => {
  const user = await authService.getProfile(req.user!.userId);
  res.status(200).json({ user });
});
