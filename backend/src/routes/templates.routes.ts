import { Router } from 'express';
import { templatesController } from '../controllers/templates.controller';

const router = Router();

router.get('/', (req, res) => templatesController.getAll(req, res));
router.get('/:id', (req, res) => templatesController.getById(req, res));

export default router;
