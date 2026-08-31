import { Router } from 'express';
import { hashtagsController } from '../controllers/hashtags.controller';

const router = Router();

router.get('/suggest', (req, res) => hashtagsController.suggest(req, res));

export default router;
