import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../lib/jwt';
import { userRepository } from '../db/repositories/user.repository';
import { organizationRepository } from '../db/repositories/organization.repository';
import type { AuthUser } from '../models/auth.model';

export const INVALID_CREDENTIALS = 'Credenciales inválidas';

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'No autorizado' });
    return;
  }

  try {
    const payload = verifyAccessToken(header.slice(7));
    const user = await userRepository.findById(payload.sub);
    if (!user) {
      res.status(401).json({ error: 'Sesión inválida' });
      return;
    }

    const org = await organizationRepository.findById(payload.orgId);
    if (!org) {
      res.status(401).json({ error: 'Organización no encontrada' });
      return;
    }

    const membership = await organizationRepository.findMembership(payload.sub, payload.orgId);
    if (!membership) {
      res.status(403).json({ error: 'Sin acceso a esta organización' });
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      organizationId: org.id,
      organizationName: org.name,
      role: membership.role,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Sesión expirada' });
  }
}
