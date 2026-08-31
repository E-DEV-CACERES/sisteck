import { z } from 'zod';

const memberRoleSchema = z.enum(['admin', 'editor', 'viewer']);

export const createInvitationSchema = z.object({
  email: z.string().email('Email inválido').max(255),
  role: memberRoleSchema.default('editor'),
});

export const acceptInvitationSchema = z.object({
  token: z.string().min(16).max(128),
});

export const updateMemberRoleSchema = z.object({
  role: memberRoleSchema,
});
