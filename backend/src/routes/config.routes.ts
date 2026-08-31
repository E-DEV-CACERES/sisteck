import { Router } from 'express';
import { configController } from '../controllers/config.controller';
import { requireRole } from '../middleware/requireRole';

const router = Router();
const ownerOnly = requireRole('owner');

router.get('/', ownerOnly, (req, res) => configController.get(req, res));
router.put('/', ownerOnly, (req, res) => configController.update(req, res));

export default router;
