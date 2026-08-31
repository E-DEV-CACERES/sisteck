import { Request, Response } from 'express';
import { integrationsService } from '../services/integrations.service';
import { metaOAuthService } from '../services/metaOAuth.service';
import { getOrganizationId } from '../lib/tenant';
import type { AiIntegrationUpdate, MetaIntegrationUpdate } from '../models/integration.model';
import { logger } from '../lib/logger';

export class IntegrationsController {
  async get(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      const role = req.user!.role;
      res.json(await integrationsService.get(organizationId, role));
    } catch (error) {
      logger.error({ err: error }, 'Error al obtener integraciones');
      res.status(500).json({ error: 'No se pudieron cargar las integraciones' });
    }
  }

  metaConnect(req: Request, res: Response): void {
    try {
      const returnTo = req.query.returnTo === 'onboarding' ? 'onboarding' : 'settings';
      const url = metaOAuthService.getConnectUrl({
        organizationId: req.user!.organizationId,
        userId: req.user!.id,
        returnTo,
      });
      res.json({ url });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo iniciar OAuth';
      res.status(400).json({ error: message });
    }
  }

  async metaCallback(req: Request, res: Response): Promise<void> {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const oauthError = typeof req.query.error === 'string' ? req.query.error : '';

    if (oauthError) {
      const message = typeof req.query.error_description === 'string'
        ? req.query.error_description
        : 'Autorización cancelada';
      res.redirect(`${process.env.FRONTEND_URL ?? 'http://localhost:5173'}/app/configuracion?meta=error&message=${encodeURIComponent(message)}`);
      return;
    }

    if (!code || !state) {
      res.redirect(`${process.env.FRONTEND_URL ?? 'http://localhost:5173'}/app/configuracion?meta=error&message=${encodeURIComponent('Parámetros OAuth incompletos')}`);
      return;
    }

    const redirectUrl = await metaOAuthService.handleCallback(code, state);
    res.redirect(redirectUrl);
  }

  async getMetaOAuthSession(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      const { sessionId } = req.params;
      const pages = await metaOAuthService.getSession(sessionId, organizationId);
      if (!pages) {
        res.status(404).json({ error: 'Sesión OAuth no encontrada o expirada' });
        return;
      }
      res.json({ pages });
    } catch (error) {
      logger.error({ err: error }, 'Error al obtener sesión OAuth Meta');
      res.status(500).json({ error: 'No se pudo cargar la sesión OAuth' });
    }
  }

  async completeMetaOAuthSession(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      const { sessionId } = req.params;
      const { pageId } = req.body as { pageId?: string };
      if (!pageId) {
        res.status(400).json({ error: 'pageId es requerido' });
        return;
      }

      await metaOAuthService.completeSession(sessionId, organizationId, pageId);
      const integrations = await integrationsService.get(organizationId, req.user!.role);
      res.json({ meta: integrations.meta });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'No se pudo completar la conexión';
      res.status(400).json({ error: message });
    }
  }

  async updateMeta(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      const dto = req.body as MetaIntegrationUpdate;
      const meta = await integrationsService.updateMeta(organizationId, dto);
      res.json({ meta });
    } catch (error) {
      logger.error({ err: error }, 'Error al guardar Meta');
      res.status(500).json({ error: 'No se pudo guardar la integración de Meta' });
    }
  }

  async updateAi(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      const dto = req.body as AiIntegrationUpdate;
      const ai = await integrationsService.updateAi(organizationId, dto);
      res.json({ ai });
    } catch (error) {
      logger.error({ err: error }, 'Error al guardar IA');
      res.status(500).json({ error: 'No se pudo guardar la configuración de IA' });
    }
  }

  async disconnectMeta(req: Request, res: Response): Promise<void> {
    try {
      const organizationId = getOrganizationId(req);
      await integrationsService.disconnectMeta(organizationId);
      res.status(204).send();
    } catch (error) {
      logger.error({ err: error }, 'Error al desconectar Meta');
      res.status(500).json({ error: 'No se pudo desconectar Meta' });
    }
  }
}

export const integrationsController = new IntegrationsController();
