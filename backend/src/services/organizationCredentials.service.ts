import { integrationRepository } from '../db/repositories/integration.repository';
import { organizationAiRepository } from '../db/repositories/organizationAi.repository';
import type { ResolvedAiCredentials, ResolvedMetaCredentials } from '../models/integration.model';

function platformGeminiKey(): string | undefined {
  return process.env.GEMINI_API_KEY?.trim() || undefined;
}

function platformOpenAiKey(): string | undefined {
  return process.env.OPENAI_API_KEY?.trim() || undefined;
}

function platformMetaToken(): string | undefined {
  return process.env.META_PAGE_ACCESS_TOKEN?.trim() || undefined;
}

function platformMetaPageId(): string | undefined {
  return process.env.META_PAGE_ID?.trim() || undefined;
}

function platformMetaIgUserId(): string | undefined {
  return process.env.META_IG_USER_ID?.trim() || undefined;
}

export async function resolveMetaCredentials(
  organizationId: string,
): Promise<ResolvedMetaCredentials | null> {
  const integration = await integrationRepository.findMeta(organizationId);

  const pageAccessToken = integration?.accessToken || platformMetaToken() || '';
  const pageId = integration?.pageId || platformMetaPageId() || '';
  const igUserId = integration?.igUserId || platformMetaIgUserId() || '';

  if (!pageAccessToken || !pageId) {
    return null;
  }

  return { pageAccessToken, pageId, igUserId };
}

export async function resolveAiCredentials(organizationId: string): Promise<ResolvedAiCredentials> {
  const config = await organizationAiRepository.ensureDefault(organizationId);
  const usePlatform = config.usePlatformKeys;

  const geminiApiKey = usePlatform
    ? platformGeminiKey()
    : config.geminiApiKey;
  const openaiApiKey = usePlatform
    ? platformOpenAiKey()
    : config.openaiApiKey;

  const geminiTextModel =
    config.geminiTextModel?.trim()
    || process.env.GEMINI_TEXT_MODEL?.trim()
    || 'gemini-2.0-flash';
  const geminiImageModel =
    config.geminiImageModel?.trim()
    || process.env.GEMINI_IMAGE_MODEL?.trim()
    || 'imagen-4.0-fast-generate-001';

  if (geminiApiKey) {
    return {
      provider: 'gemini',
      geminiApiKey,
      geminiTextModel,
      geminiImageModel,
    };
  }

  if (openaiApiKey) {
    return {
      provider: 'openai',
      openaiApiKey,
      geminiTextModel,
      geminiImageModel,
    };
  }

  return {
    provider: 'mock',
    geminiTextModel,
    geminiImageModel,
  };
}

export async function isMetaConfigured(organizationId: string): Promise<boolean> {
  return (await resolveMetaCredentials(organizationId)) !== null;
}
