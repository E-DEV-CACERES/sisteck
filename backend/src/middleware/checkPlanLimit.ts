import type { Request, Response, NextFunction } from 'express';
import { getOrganizationId } from '../lib/tenant';
import { usageService } from '../services/usage.service';

export function checkPlanLimit(type: 'text' | 'image') {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const organizationId = getOrganizationId(req);
      const check = type === 'text'
        ? await usageService.checkTextGeneration(organizationId)
        : await usageService.checkImageGeneration(organizationId);

      if (!check.allowed) {
        res.status(429).json({
          error: check.message,
          code: 'PLAN_LIMIT_EXCEEDED',
          usage: check.usage,
          limits: check.limits,
        });
        return;
      }
      next();
    } catch {
      res.status(500).json({ error: 'No se pudo verificar el límite del plan' });
    }
  };
}
