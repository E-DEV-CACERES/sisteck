import { Request, Response } from 'express';
import { analyticsService } from '../services/analytics.service';
import { getOrganizationId } from '../lib/tenant';

export class AnalyticsController {
  async get(req: Request, res: Response): Promise<void> {
    const organizationId = getOrganizationId(req);
    const analytics = await analyticsService.get(organizationId);
    res.json(analytics);
  }
}

export const analyticsController = new AnalyticsController();
