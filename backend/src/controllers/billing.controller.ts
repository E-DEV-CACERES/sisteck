import { Request, Response } from 'express';
import { billingService } from '../services/billing.service';
import { getOrganizationId } from '../lib/tenant';

export class BillingController {
  getPlans(_req: Request, res: Response): void {
    res.json({ plans: billingService.listPlans() });
  }

  async getUsage(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      res.json(await billingService.getUsage(organizationId));
    } catch (error) {
      console.error('Error al obtener uso:', error);
      res.status(500).json({ error: 'No se pudo cargar el uso del plan' });
    }
  }

  async checkout(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      const email = req.user!.email;
      const result = await billingService.createCheckout(organizationId, email);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al crear checkout';
      res.status(400).json({ error: message });
    }
  }

  async portal(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      const result = await billingService.createPortal(organizationId);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al abrir portal';
      res.status(400).json({ error: message });
    }
  }
}

export const billingController = new BillingController();
