import { query, execute } from '../client';
import { Post, CreatePostDto, UpdatePostDto, PostType } from '../../models/post.model';

interface PostRow {
  id: string;
  type: string;
  content: string;
  hashtags: string;
  image_url: string | null;
  status: string;
  scheduled_at: string | null;
  published_at: string | null;
  meta_post_id: string | null;
  created_at: string;
  updated_at: string;
  organization_id: string;
}

export interface PostRecord extends Post {
  organizationId: string;
}

function rowToPost(row: PostRow): PostRecord {
  return {
    id: row.id,
    type: row.type as Post['type'],
    content: row.content,
    hashtags: JSON.parse(row.hashtags) as string[],
    imageUrl: row.image_url ?? undefined,
    status: row.status as Post['status'],
    scheduledAt: row.scheduled_at ?? undefined,
    publishedAt: row.published_at ?? undefined,
    metaPostId: row.meta_post_id ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    organizationId: row.organization_id,
  };
}

function toPublicPost(record: PostRecord): Post {
  const { organizationId: _orgId, ...post } = record;
  return post;
}

export const postsRepository = {
  async findAll(organizationId: string): Promise<Post[]> {
    const rows = await query<PostRow>(
      'SELECT * FROM posts WHERE organization_id = $1 ORDER BY created_at DESC',
      [organizationId],
    );
    return rows.map((row) => toPublicPost(rowToPost(row)));
  },

  async findById(organizationId: string, id: string): Promise<Post | undefined> {
    const row = await query<PostRow>(
      'SELECT * FROM posts WHERE id = $1 AND organization_id = $2',
      [id, organizationId],
    );
    return row[0] ? toPublicPost(rowToPost(row[0])) : undefined;
  },

  async findByIdGlobal(id: string): Promise<PostRecord | undefined> {
    const rows = await query<PostRow>('SELECT * FROM posts WHERE id = $1', [id]);
    return rows[0] ? rowToPost(rows[0]) : undefined;
  },

  async create(organizationId: string, post: Post): Promise<Post> {
    await execute(
      `INSERT INTO posts (
        id, type, content, hashtags, image_url, status, scheduled_at,
        published_at, meta_post_id, created_at, updated_at, organization_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        post.id,
        post.type,
        post.content,
        JSON.stringify(post.hashtags),
        post.imageUrl ?? null,
        post.status,
        post.scheduledAt ?? null,
        post.publishedAt ?? null,
        post.metaPostId ?? null,
        post.createdAt,
        post.updatedAt,
        organizationId,
      ],
    );
    return post;
  },

  async update(
    organizationId: string,
    id: string,
    existing: Post,
    dto: UpdatePostDto,
    now: string,
  ): Promise<Post | null> {
    const updated: Post = {
      ...existing,
      ...dto,
      updatedAt: now,
    };

    const changed = await execute(
      `UPDATE posts SET type = $1, content = $2, hashtags = $3, image_url = $4, status = $5,
       scheduled_at = $6, published_at = $7, meta_post_id = $8, updated_at = $9
       WHERE id = $10 AND organization_id = $11`,
      [
        updated.type,
        updated.content,
        JSON.stringify(updated.hashtags),
        updated.imageUrl ?? null,
        updated.status,
        updated.scheduledAt ?? null,
        updated.publishedAt ?? null,
        updated.metaPostId ?? null,
        updated.updatedAt,
        id,
        organizationId,
      ],
    );
    if (changed === 0) return null;
    return updated;
  },

  async delete(organizationId: string, id: string): Promise<boolean> {
    const changed = await execute(
      'DELETE FROM posts WHERE id = $1 AND organization_id = $2',
      [id, organizationId],
    );
    return changed > 0;
  },

  async findByStatus(organizationId: string, status: Post['status']): Promise<Post[]> {
    const rows = await query<PostRow>(
      'SELECT * FROM posts WHERE organization_id = $1 AND status = $2 ORDER BY created_at DESC',
      [organizationId, status],
    );
    return rows.map((row) => toPublicPost(rowToPost(row)));
  },

  async findByType(organizationId: string, type: PostType): Promise<Post[]> {
    const rows = await query<PostRow>(
      'SELECT * FROM posts WHERE organization_id = $1 AND type = $2 ORDER BY created_at DESC',
      [organizationId, type],
    );
    return rows.map((row) => toPublicPost(rowToPost(row)));
  },

  buildFromDto(dto: CreatePostDto, id: string, now: string): Post {
    return {
      id,
      type: dto.type,
      content: dto.content,
      hashtags: dto.hashtags ?? [],
      imageUrl: dto.imageUrl,
      status: dto.status ?? 'draft',
      createdAt: now,
      updatedAt: now,
    };
  },
};
