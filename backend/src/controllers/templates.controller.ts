import { Request, Response } from 'express';
import { templatesService } from '../services/templates.service';
import { PostType } from '../models/post.model';

export class TemplatesController {
  getAll(req: Request, res: Response): void {
    const type = req.query.type as PostType | undefined;
    const templates = templatesService.findAll(type);
    res.json(templates);
  }

  getById(req: Request, res: Response): void {
    const template = templatesService.findById(req.params.id);
    if (!template) {
      res.status(404).json({ error: 'Plantilla no encontrada' });
      return;
    }
    res.json(template);
  }
}

export const templatesController = new TemplatesController();
