import { v4 as uuidv4 } from 'uuid';
import { queryOne, execute } from '../client';
import { encryptSecret, decryptSecret } from '../../lib/crypto';

export interface MetaOAuthPageOption {
  id: string;
  name: string;
  hasInstagram: boolean;
}

interface SessionRow {
  id: string;
  organization_id: string;
  user_access_token_encrypted: string;
  pages_json: string;
  expires_at: string;
  created_at: string;
}

export const metaOAuthSessionRepository = {
  async create(
    organizationId: string,
    userAccessToken: string,
    pages: MetaOAuthPageOption[],
  ): Promise<string> {
    const id = uuidv4();
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await execute(
      `INSERT INTO meta_oauth_sessions (id, organization_id, user_access_token_encrypted, pages_json, expires_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        id,
        organizationId,
        encryptSecret(userAccessToken),
        JSON.stringify(pages),
        expiresAt,
        now,
      ],
    );
    return id;
  },

  async findById(id: string, organizationId: string): Promise<{
    id: string;
    userAccessToken: string;
    pages: MetaOAuthPageOption[];
    expiresAt: string;
  } | null> {
    const row = await queryOne<SessionRow>(
      'SELECT * FROM meta_oauth_sessions WHERE id = $1 AND organization_id = $2',
      [id, organizationId],
    );

    if (!row) return null;
    if (new Date(row.expires_at).getTime() < Date.now()) {
      await this.delete(id, organizationId);
      return null;
    }

    return {
      id: row.id,
      userAccessToken: decryptSecret(row.user_access_token_encrypted),
      pages: JSON.parse(row.pages_json) as MetaOAuthPageOption[],
      expiresAt: row.expires_at,
    };
  },

  async delete(id: string, organizationId: string): Promise<void> {
    await execute(
      'DELETE FROM meta_oauth_sessions WHERE id = $1 AND organization_id = $2',
      [id, organizationId],
    );
  },

  async purgeExpired(): Promise<void> {
    await execute('DELETE FROM meta_oauth_sessions WHERE expires_at < $1', [new Date().toISOString()]);
  },
};
