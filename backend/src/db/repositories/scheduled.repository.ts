import { query, execute } from '../client';
import { ScheduledPost } from '../../models/scheduled-post.model';

interface ScheduledRow {
  id: string;
  post_id: string;
  scheduled_at: string;
  platform: string;
  status: string;
  error_message: string | null;
  created_at: string;
}

function rowToScheduled(row: ScheduledRow): ScheduledPost {
  return {
    id: row.id,
    postId: row.post_id,
    scheduledAt: row.scheduled_at,
    platform: row.platform as ScheduledPost['platform'],
    status: row.status as ScheduledPost['status'],
    errorMessage: row.error_message ?? undefined,
    createdAt: row.created_at,
  };
}

const ORG_JOIN = `
  FROM scheduled_posts s
  INNER JOIN posts p ON p.id = s.post_id
`;

export const scheduledRepository = {
  async create(scheduled: ScheduledPost): Promise<ScheduledPost> {
    await execute(
      `INSERT INTO scheduled_posts (id, post_id, scheduled_at, platform, status, error_message, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        scheduled.id,
        scheduled.postId,
        scheduled.scheduledAt,
        scheduled.platform,
        scheduled.status,
        scheduled.errorMessage ?? null,
        scheduled.createdAt,
      ],
    );
    return scheduled;
  },

  async findAll(organizationId: string): Promise<ScheduledPost[]> {
    const rows = await query<ScheduledRow>(
      `SELECT s.* ${ORG_JOIN} WHERE p.organization_id = $1 ORDER BY s.scheduled_at ASC`,
      [organizationId],
    );
    return rows.map(rowToScheduled);
  },

  async findById(organizationId: string, id: string): Promise<ScheduledPost | undefined> {
    const rows = await query<ScheduledRow>(
      `SELECT s.* ${ORG_JOIN} WHERE s.id = $1 AND p.organization_id = $2`,
      [id, organizationId],
    );
    return rows[0] ? rowToScheduled(rows[0]) : undefined;
  },

  async findByIdGlobal(id: string): Promise<ScheduledPost | undefined> {
    const rows = await query<ScheduledRow>('SELECT * FROM scheduled_posts WHERE id = $1', [id]);
    return rows[0] ? rowToScheduled(rows[0]) : undefined;
  },

  async findPending(organizationId: string): Promise<ScheduledPost[]> {
    const rows = await query<ScheduledRow>(
      `SELECT s.* ${ORG_JOIN}
       WHERE p.organization_id = $1 AND s.status = 'pending'
       ORDER BY s.scheduled_at ASC`,
      [organizationId],
    );
    return rows.map(rowToScheduled);
  },

  async findDuePending(): Promise<ScheduledPost[]> {
    const now = new Date().toISOString();
    const rows = await query<ScheduledRow>(
      `SELECT * FROM scheduled_posts
       WHERE status = 'pending' AND scheduled_at <= $1
       ORDER BY scheduled_at ASC`,
      [now],
    );
    return rows.map(rowToScheduled);
  },

  async updateStatus(
    id: string,
    status: ScheduledPost['status'],
    errorMessage?: string,
  ): Promise<void> {
    await execute(
      'UPDATE scheduled_posts SET status = $1, error_message = $2 WHERE id = $3',
      [status, errorMessage ?? null, id],
    );
  },
};
