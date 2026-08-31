import { Router } from 'express';
import { billingController } from '../controllers/billing.controller';
import { requireRole } from '../middleware/requireRole';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();
const ownerOnly = requireRole('owner');

router.get('/plans', (_req, res) => billingController.getPlans(_req, res));
router.get('/usage', (req, res) => billingController.getUsage(req, res));
router.post('/checkout', ownerOnly, asyncHandler((req, res) => billingController.checkout(req, res)));
router.post('/portal', ownerOnly, asyncHandler((req, res) => billingController.portal(req, res)));

export default router;
