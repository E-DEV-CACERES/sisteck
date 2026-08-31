import { Request, Response } from 'express';
import { AppConfigUpdate } from '../models/config.model';
import { configService } from '../services/config.service';

export class ConfigController {
  get(_req: Request, res: Response): void {
    try {
      res.json(configService.get());
    } catch (error) {
      console.error('Error al obtener configuración:', error);
      res.status(500).json({ error: 'No se pudo cargar la configuración del sistema' });
    }
  }

  update(req: Request, res: Response): void {
    try {
      const dto = req.body as AppConfigUpdate;
      const result = configService.update(dto);
      res.json(result);
    } catch (error) {
      console.error('Error al guardar configuración:', error);
      res.status(500).json({ error: 'No se pudo guardar la configuración del sistema' });
    }
  }
}

export const configController = new ConfigController();
