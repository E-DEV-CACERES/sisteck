import type { Request } from 'express';

export function getOrganizationId(req: Request): string {
  const orgId = req.user?.organizationId;
  if (!orgId) {
    throw new Error('Organización no disponible en la solicitud');
  }
  return orgId;
}
