import type { MemberRole } from '../models/auth.model';
import type {
  AiIntegrationUpdate,
  AiIntegrationView,
  IntegrationsResponse,
  MetaIntegrationUpdate,
  MetaIntegrationView,
} from '../models/integration.model';
import { maskSecret } from '../lib/crypto';
import { integrationRepository } from '../db/repositories/integration.repository';
import { organizationAiRepository } from '../db/repositories/organizationAi.repository';
import {
  isMetaConfigured,
  resolveAiCredentials,
} from './organizationCredentials.service';
import { metaOAuthService } from './metaOAuth.service';

const EDIT_ROLES: MemberRole[] = ['owner', 'admin'];

function canEdit(role: MemberRole): boolean {
  return EDIT_ROLES.includes(role);
}

async function buildMetaView(organizationId: string): Promise<MetaIntegrationView> {
  const integration = await integrationRepository.findMeta(organizationId);
  const token = integration?.accessToken ?? '';

  return {
    connected: await isMetaConfigured(organizationId),
    pageId: integration?.pageId ?? '',
    igUserId: integration?.igUserId ?? '',
    pageAccessToken: maskSecret(token),
    pageAccessTokenConfigured: Boolean(integration?.accessToken?.trim()),
    connectedAt: integration?.connectedAt,
    oauthEnabled: metaOAuthService.oauthEnabled(),
  };
}

async function buildAiView(organizationId: string): Promise<AiIntegrationView> {
  const config = await organizationAiRepository.ensureDefault(organizationId);
  const resolved = await resolveAiCredentials(organizationId);

  return {
    usePlatformKeys: config.usePlatformKeys,
    geminiApiKey: maskSecret(config.geminiApiKey ?? ''),
    geminiApiKeyConfigured: Boolean(config.geminiApiKey?.trim()),
    openaiApiKey: maskSecret(config.openaiApiKey ?? ''),
    openaiApiKeyConfigured: Boolean(config.openaiApiKey?.trim()),
    geminiTextModel: resolved.geminiTextModel,
    geminiImageModel: resolved.geminiImageModel,
    provider: resolved.provider,
    textModel: resolved.provider === 'openai' ? 'gpt-4o-mini' : resolved.geminiTextModel,
    imageModel: resolved.provider === 'openai' ? 'dall-e-3' : resolved.geminiImageModel,
  };
}

export class IntegrationsService {
  async get(organizationId: string, role: MemberRole): Promise<IntegrationsResponse> {
    return {
      meta: await buildMetaView(organizationId),
      ai: await buildAiView(organizationId),
      canEdit: canEdit(role),
    };
  }

  async updateMeta(organizationId: string, dto: MetaIntegrationUpdate): Promise<MetaIntegrationView> {
    await integrationRepository.upsertMeta(organizationId, {
      pageId: dto.pageId,
      igUserId: dto.igUserId,
      accessToken: dto.pageAccessToken,
    });
    return buildMetaView(organizationId);
  }

  async updateAi(organizationId: string, dto: AiIntegrationUpdate): Promise<AiIntegrationView> {
    await organizationAiRepository.upsert(organizationId, {
      usePlatformKeys: dto.usePlatformKeys,
      geminiApiKey: dto.geminiApiKey,
      openaiApiKey: dto.openaiApiKey,
      geminiTextModel: dto.geminiTextModel,
      geminiImageModel: dto.geminiImageModel,
    });
    return buildAiView(organizationId);
  }

  async disconnectMeta(organizationId: string): Promise<void> {
    await integrationRepository.deleteMeta(organizationId);
  }
}

export const integrationsService = new IntegrationsService();
