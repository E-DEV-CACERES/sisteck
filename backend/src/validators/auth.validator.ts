import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Email inválido').max(255),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(2, 'Nombre muy corto').max(100),
  organizationName: z.string().trim().min(2).max(100).optional(),
  inviteToken: z.string().min(16).max(128).optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Email inválido').max(255),
  password: z.string().min(1).max(128),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
