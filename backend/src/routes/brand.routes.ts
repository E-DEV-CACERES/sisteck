import { Router } from 'express';
import { brandController } from '../controllers/brand.controller';

const router = Router();

router.get('/', (req, res) => brandController.get(req, res));
router.put('/', (req, res) => brandController.update(req, res));

export default router;
