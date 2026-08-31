import { Router } from 'express';
import { organizationsController } from '../controllers/organizations.controller';

const router = Router();

router.get('/', (req, res) => organizationsController.list(req, res));
router.post('/switch', (req, res) => organizationsController.switch(req, res));
router.post('/onboarding/complete', (req, res) => organizationsController.completeOnboarding(req, res));

export default router;
