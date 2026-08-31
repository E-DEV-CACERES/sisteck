import { Request, Response } from 'express';
import { hashtagsService } from '../services/hashtags.service';

export class HashtagsController {
  suggest(req: Request, res: Response): void {
    const topic = (req.query.topic as string) ?? '';
    if (!topic) {
      res.status(400).json({ error: 'El parámetro topic es requerido' });
      return;
    }
    const result = hashtagsService.suggest(topic);
    res.json(result);
  }
}

export const hashtagsController = new HashtagsController();
