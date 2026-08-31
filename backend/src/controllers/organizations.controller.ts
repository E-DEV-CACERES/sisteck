import type { Request, Response } from 'express';
import { organizationService } from '../services/organization.service';
import { setRefreshCookie } from '../services/auth.service';

export class OrganizationsController {
  async list(req: Request, res: Response): Promise<void> {
    const orgs = await organizationService.listForUser(req.user!.id);
    res.json({ organizations: orgs });
  }

  async switch(req: Request, res: Response): Promise<void> {
    const { organizationId } = req.body as { organizationId?: string };
    if (!organizationId) {
      res.status(400).json({ error: 'organizationId es requerido' });
      return;
    }

    const result = await organizationService.switchOrganization(req.user!.id, organizationId);
    if (!result) {
      res.status(403).json({ error: 'Sin acceso a esta organización' });
      return;
    }

    setRefreshCookie(res, result.refreshToken);
    res.json(result.auth);
  }

  async completeOnboarding(req: Request, res: Response): Promise<void> {
    const organizationId = req.user!.organizationId;
    const ok = await organizationService.completeOnboarding(req.user!.id, organizationId);
    if (!ok) {
      res.status(403).json({ error: 'No se pudo completar el onboarding' });
      return;
    }
    res.json({ completed: true });
  }
}

export const organizationsController = new OrganizationsController();
