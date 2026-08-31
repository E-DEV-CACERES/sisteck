import { v4 as uuidv4 } from 'uuid';
import { queryOne, execute } from '../client';
import { encryptSecret, decryptSecret } from '../../lib/crypto';

interface IntegrationRow {
  id: string;
  organization_id: string;
  provider: string;
  page_id: string | null;
  ig_user_id: string | null;
  access_token_encrypted: string | null;
  connected_at: string;
}

export interface MetaIntegrationRecord {
  id: string;
  organizationId: string;
  pageId?: string;
  igUserId?: string;
  accessToken?: string;
  connectedAt: string;
}

function rowToRecord(row: IntegrationRow): MetaIntegrationRecord {
  let accessToken: string | undefined;
  if (row.access_token_encrypted) {
    try {
      accessToken = decryptSecret(row.access_token_encrypted);
    } catch {
      accessToken = undefined;
    }
  }

  return {
    id: row.id,
    organizationId: row.organization_id,
    pageId: row.page_id ?? undefined,
    igUserId: row.ig_user_id ?? undefined,
    accessToken,
    connectedAt: row.connected_at,
  };
}

export const integrationRepository = {
  async findMeta(organizationId: string): Promise<MetaIntegrationRecord | null> {
    const row = await queryOne<IntegrationRow>(
      `SELECT * FROM organization_integrations WHERE organization_id = $1 AND provider = 'meta'`,
      [organizationId],
    );
    return row ? rowToRecord(row) : null;
  },

  async upsertMeta(
    organizationId: string,
    data: { pageId?: string; igUserId?: string; accessToken?: string },
  ): Promise<MetaIntegrationRecord> {
    const existing = await this.findMeta(organizationId);
    const raw = await this.findMetaRaw(organizationId);
    const now = new Date().toISOString();

    const pageId = data.pageId !== undefined ? data.pageId : (existing?.pageId ?? null);
    const igUserId = data.igUserId !== undefined ? data.igUserId : (existing?.igUserId ?? null);
    let accessTokenEncrypted = raw?.access_token_encrypted ?? null;

    if (data.accessToken?.trim()) {
      accessTokenEncrypted = encryptSecret(data.accessToken.trim());
    }

    if (existing) {
      await execute(
        `UPDATE organization_integrations
         SET page_id = $1, ig_user_id = $2, access_token_encrypted = $3, connected_at = $4
         WHERE organization_id = $5 AND provider = 'meta'`,
        [pageId, igUserId, accessTokenEncrypted, now, organizationId],
      );
    } else {
      const id = uuidv4();
      await execute(
        `INSERT INTO organization_integrations (
          id, organization_id, provider, page_id, ig_user_id, access_token_encrypted, connected_at
        ) VALUES ($1, $2, 'meta', $3, $4, $5, $6)`,
        [id, organizationId, pageId, igUserId, accessTokenEncrypted, now],
      );
    }

    return (await this.findMeta(organizationId))!;
  },

  async findMetaRaw(organizationId: string): Promise<IntegrationRow | null> {
    return queryOne<IntegrationRow>(
      `SELECT * FROM organization_integrations WHERE organization_id = $1 AND provider = 'meta'`,
      [organizationId],
    );
  },

  async deleteMeta(organizationId: string): Promise<boolean> {
    const changed = await execute(
      `DELETE FROM organization_integrations WHERE organization_id = $1 AND provider = 'meta'`,
      [organizationId],
    );
    return changed > 0;
  },
};
