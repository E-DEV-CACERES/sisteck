import { queryOne, execute, boolParam } from '../client';
import { decryptSecret, encryptSecret } from '../../lib/crypto';

interface AiConfigRow {
  organization_id: string;
  gemini_api_key_encrypted: string | null;
  openai_api_key_encrypted: string | null;
  use_platform_keys: boolean | number;
  gemini_text_model: string | null;
  gemini_image_model: string | null;
  updated_at: string;
}

export interface OrganizationAiConfig {
  organizationId: string;
  usePlatformKeys: boolean;
  geminiApiKey?: string;
  openaiApiKey?: string;
  geminiTextModel?: string;
  geminiImageModel?: string;
  updatedAt: string;
}

function isUsePlatformKeys(value: boolean | number): boolean {
  return value === true || value === 1;
}

function decryptOptional(value: string | null): string | undefined {
  if (!value) return undefined;
  try {
    return decryptSecret(value);
  } catch {
    return undefined;
  }
}

function rowToConfig(row: AiConfigRow): OrganizationAiConfig {
  return {
    organizationId: row.organization_id,
    usePlatformKeys: isUsePlatformKeys(row.use_platform_keys),
    geminiApiKey: decryptOptional(row.gemini_api_key_encrypted),
    openaiApiKey: decryptOptional(row.openai_api_key_encrypted),
    geminiTextModel: row.gemini_text_model ?? undefined,
    geminiImageModel: row.gemini_image_model ?? undefined,
    updatedAt: row.updated_at,
  };
}

export const organizationAiRepository = {
  async find(organizationId: string): Promise<OrganizationAiConfig | null> {
    const row = await this.findRaw(organizationId);
    return row ? rowToConfig(row) : null;
  },

  async findRaw(organizationId: string): Promise<AiConfigRow | null> {
    return queryOne<AiConfigRow>(
      'SELECT * FROM organization_ai_config WHERE organization_id = $1',
      [organizationId],
    );
  },

  async ensureDefault(organizationId: string): Promise<OrganizationAiConfig> {
    const existing = await this.find(organizationId);
    if (existing) return existing;

    const now = new Date().toISOString();
    await execute(
      `INSERT INTO organization_ai_config (
        organization_id, use_platform_keys, updated_at
      ) VALUES ($1, $2, $3)
      ON CONFLICT (organization_id) DO NOTHING`,
      [organizationId, boolParam(true), now],
    );
    return (await this.find(organizationId))!;
  },

  async upsert(
    organizationId: string,
    data: {
      usePlatformKeys?: boolean;
      geminiApiKey?: string;
      openaiApiKey?: string;
      geminiTextModel?: string;
      geminiImageModel?: string;
    },
  ): Promise<OrganizationAiConfig> {
    const raw = await this.findRaw(organizationId);
    const current = await this.ensureDefault(organizationId);
    const now = new Date().toISOString();

    const usePlatformKeys = data.usePlatformKeys ?? current.usePlatformKeys;
    let geminiEncrypted = raw?.gemini_api_key_encrypted ?? null;
    let openaiEncrypted = raw?.openai_api_key_encrypted ?? null;

    if (data.geminiApiKey !== undefined) {
      geminiEncrypted = data.geminiApiKey.trim()
        ? encryptSecret(data.geminiApiKey.trim())
        : null;
    }
    if (data.openaiApiKey !== undefined) {
      openaiEncrypted = data.openaiApiKey.trim()
        ? encryptSecret(data.openaiApiKey.trim())
        : null;
    }

    const geminiTextModel =
      data.geminiTextModel?.trim()
      || current.geminiTextModel
      || null;
    const geminiImageModel =
      data.geminiImageModel?.trim()
      || current.geminiImageModel
      || null;

    await execute(
      `INSERT INTO organization_ai_config (
        organization_id, gemini_api_key_encrypted, openai_api_key_encrypted,
        use_platform_keys, gemini_text_model, gemini_image_model, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT(organization_id) DO UPDATE SET
        gemini_api_key_encrypted = excluded.gemini_api_key_encrypted,
        openai_api_key_encrypted = excluded.openai_api_key_encrypted,
        use_platform_keys = excluded.use_platform_keys,
        gemini_text_model = excluded.gemini_text_model,
        gemini_image_model = excluded.gemini_image_model,
        updated_at = excluded.updated_at`,
      [
        organizationId,
        geminiEncrypted,
        openaiEncrypted,
        usePlatformKeys ? boolParam(true) : boolParam(false),
        geminiTextModel,
        geminiImageModel,
        now,
      ],
    );
    return (await this.find(organizationId))!;
  },
};
