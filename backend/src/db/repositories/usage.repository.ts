import { v4 as uuidv4 } from 'uuid';
import { queryOne, execute } from '../client';
import type { UsageRecord } from '../../models/billing.model';
import { currentPeriod } from '../../lib/plans';

interface UsageRow {
  id: string;
  organization_id: string;
  period: string;
  posts_generated: number;
  images_generated: number;
  posts_published: number;
}

function rowToUsage(row: UsageRow): UsageRecord {
  return {
    organizationId: row.organization_id,
    period: row.period,
    postsGenerated: row.posts_generated,
    imagesGenerated: row.images_generated,
    postsPublished: row.posts_published,
  };
}

export const usageRepository = {
  async getOrCreate(organizationId: string, period = currentPeriod()): Promise<UsageRecord> {
    const existing = await this.find(organizationId, period);
    if (existing) return existing;

    const id = uuidv4();
    await execute(
      `INSERT INTO usage_records (id, organization_id, period, posts_generated, images_generated, posts_published)
       VALUES ($1, $2, $3, 0, 0, 0)`,
      [id, organizationId, period],
    );
    return (await this.find(organizationId, period))!;
  },

  async find(organizationId: string, period: string): Promise<UsageRecord | null> {
    const row = await queryOne<UsageRow>(
      'SELECT * FROM usage_records WHERE organization_id = $1 AND period = $2',
      [organizationId, period],
    );
    return row ? rowToUsage(row) : null;
  },

  async increment(
    organizationId: string,
    field: 'posts_generated' | 'images_generated' | 'posts_published',
    period = currentPeriod(),
  ): Promise<UsageRecord> {
    await this.getOrCreate(organizationId, period);
    await execute(
      `UPDATE usage_records SET ${field} = ${field} + 1
       WHERE organization_id = $1 AND period = $2`,
      [organizationId, period],
    );
    return (await this.find(organizationId, period))!;
  },
};
