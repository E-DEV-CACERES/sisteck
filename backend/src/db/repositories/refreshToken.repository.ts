import { v4 as uuidv4 } from 'uuid';
import { queryOne, execute } from '../client';
import { hashToken } from '../../lib/tokens';

interface RefreshRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
}

export const refreshTokenRepository = {
  async create(userId: string, token: string, expiresAt: Date): Promise<string> {
    const id = uuidv4();
    const now = new Date().toISOString();
    await execute(
      `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, userId, hashToken(token), expiresAt.toISOString(), now],
    );
    return id;
  },

  async findValidByToken(token: string): Promise<(RefreshRow & { user_id: string }) | null> {
    return queryOne<RefreshRow>(
      `SELECT * FROM refresh_tokens
       WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > $2`,
      [hashToken(token), new Date().toISOString()],
    );
  },

  async findValid(userId: string, token: string): Promise<RefreshRow | null> {
    return queryOne<RefreshRow>(
      `SELECT * FROM refresh_tokens
       WHERE user_id = $1 AND token_hash = $2 AND revoked_at IS NULL AND expires_at > $3`,
      [userId, hashToken(token), new Date().toISOString()],
    );
  },

  async revoke(id: string): Promise<void> {
    await execute(`UPDATE refresh_tokens SET revoked_at = $1 WHERE id = $2`, [
      new Date().toISOString(),
      id,
    ]);
  },

  async revokeAllForUser(userId: string): Promise<void> {
    await execute(
      `UPDATE refresh_tokens SET revoked_at = $1 WHERE user_id = $2 AND revoked_at IS NULL`,
      [new Date().toISOString(), userId],
    );
  },
};
