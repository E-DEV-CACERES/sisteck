import { Request, Response } from 'express';
import { brandService } from '../services/brand.service';
import { BrandConfig } from '../models/brand.model';
import { getOrganizationId } from '../lib/tenant';

export class BrandController {
  async get(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      res.json(await brandService.get(organizationId));
    } catch (error) {
      console.error('Error al obtener configuración de marca:', error);
      res.status(500).json({ error: 'No se pudo cargar la configuración de marca' });
    }
  }

  async update(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      const config = req.body as Partial<BrandConfig>;
      const updated = await brandService.update(organizationId, config);
      res.json(updated);
    } catch (error) {
      console.error('Error al actualizar configuración de marca:', error);
      res.status(500).json({ error: 'No se pudo guardar la configuración de marca' });
    }
  }
}

export const brandController = new BrandController();
