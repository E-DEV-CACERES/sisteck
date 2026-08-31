import { Router } from 'express';
import { integrationsController } from '../controllers/integrations.controller';
import { requireRole } from '../middleware/requireRole';
import { validateBody } from '../middleware/validate';
import { z } from 'zod';

const router = Router();
const canManage = requireRole('owner', 'admin');

const selectPageSchema = z.object({
  pageId: z.string().min(1),
});

router.get('/', (req, res) => integrationsController.get(req, res));
router.get('/meta/connect', canManage, (req, res) => integrationsController.metaConnect(req, res));
router.get('/meta/oauth-sessions/:sessionId', canManage, (req, res) =>
  integrationsController.getMetaOAuthSession(req, res));
router.post(
  '/meta/oauth-sessions/:sessionId/complete',
  canManage,
  validateBody(selectPageSchema),
  (req, res) => void integrationsController.completeMetaOAuthSession(req, res),
);
router.put('/meta', canManage, (req, res) => integrationsController.updateMeta(req, res));
router.put('/ai', canManage, (req, res) => integrationsController.updateAi(req, res));
router.delete('/meta', canManage, (req, res) => integrationsController.disconnectMeta(req, res));

export default router;
