import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import postsRoutes from './posts.routes';
import templatesRoutes from './templates.routes';
import brandRoutes from './brand.routes';
import hashtagsRoutes from './hashtags.routes';
import analyticsRoutes from './analytics.routes';
import configRoutes from './config.routes';
import integrationsRoutes from './integrations.routes';
import billingRoutes from './billing.routes';
import organizationsRoutes from './organizations.routes';
import teamRoutes from './team.routes';
import authRoutes from './auth.routes';
import { billingController } from '../controllers/billing.controller';
import { teamController } from '../controllers/team.controller';
import { integrationsController } from '../controllers/integrations.controller';
import { authenticate } from '../middleware/authenticate';
import { queryOne } from '../db/client';

const router = Router();

router.get('/health', async (_req, res) => {
  const timestamp = new Date().toISOString();
  try {
    await queryOne('SELECT 1 AS ok');
    res.json({
      status: 'ok',
      service: 'Sistek Honduras API',
      database: 'connected',
      timestamp,
    });
  } catch {
    res.status(503).json({
      status: 'degraded',
      service: 'Sistek Honduras API',
      database: 'unavailable',
      timestamp,
    });
  }
});

router.use('/auth', authRoutes);

router.get('/billing/plans', (_req, res) => billingController.getPlans(_req, res));

router.get('/team/invites/preview/:token', (req, res) =>
  teamController.previewInvitation(req, res));

router.get('/integrations/meta/callback', (req, res) =>
  void integrationsController.metaCallback(req, res));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Espera un momento.' },
});

router.use(apiLimiter);
router.use(authenticate);

router.use('/posts', postsRoutes);
router.use('/templates', templatesRoutes);
router.use('/brand', brandRoutes);
router.use('/hashtags', hashtagsRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/integrations', integrationsRoutes);
router.use('/billing', billingRoutes);
router.use('/organizations', organizationsRoutes);
router.use('/team', teamRoutes);
router.use('/config', configRoutes);

export default router;
