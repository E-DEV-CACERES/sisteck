import { Router } from 'express';
import { handleStripeWebhook } from '../controllers/webhook.controller';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.post('/stripe', asyncHandler(handleStripeWebhook));

export default router;
