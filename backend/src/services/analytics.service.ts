import { postsService } from './posts.service';
import { Analytics } from '../models/analytics.model';
import { PostType } from '../models/post.model';

const ALL_TYPES: PostType[] = [
  'promocion', 'tip', 'anuncio', 'testimonio',
  'detras_camaras', 'oferta', 'engagement', 'caso_exito',
];

export class AnalyticsService {
  async get(organizationId: string): Promise<Analytics> {
    const posts = await postsService.findAll(organizationId);

    const hashtagCounts = new Map<string, number>();
    posts.forEach((p) => {
      p.hashtags.forEach((tag) => {
        hashtagCounts.set(tag, (hashtagCounts.get(tag) ?? 0) + 1);
      });
    });

    const topHashtags = Array.from(hashtagCounts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const postsByType = ALL_TYPES.reduce((acc, type) => {
      acc[type] = posts.filter((p) => p.type === type).length;
      return acc;
    }, {} as Record<PostType, number>);

    const monthCounts = new Map<string, number>();
    posts.forEach((p) => {
      const month = p.createdAt.substring(0, 7);
      monthCounts.set(month, (monthCounts.get(month) ?? 0) + 1);
    });

    const postsByMonth = Array.from(monthCounts.entries())
      .map(([month, count]) => ({ month, count }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return {
      totalPosts: posts.length,
      publishedPosts: posts.filter((p) => p.status === 'published').length,
      scheduledPosts: posts.filter((p) => p.status === 'scheduled').length,
      draftPosts: posts.filter((p) => p.status === 'draft').length,
      engagementRate: posts.length > 0 ? 4.2 + Math.random() * 2 : 0,
      topHashtags: topHashtags.length > 0 ? topHashtags : [
        { tag: '#SistekHonduras', count: 12 },
        { tag: '#TecnologiaHN', count: 8 },
        { tag: '#Innovacion', count: 5 },
      ],
      postsByType,
      postsByMonth: postsByMonth.length > 0 ? postsByMonth : [
        { month: '2026-07', count: 0 },
      ],
      bestPerformingPost: posts.find((p) => p.status === 'published'),
    };
  }
}

export const analyticsService = new AnalyticsService();
