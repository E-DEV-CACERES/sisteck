import { Post, PostType } from './post.model';

export interface Analytics {
  totalPosts: number;
  publishedPosts: number;
  scheduledPosts: number;
  draftPosts: number;
  engagementRate: number;
  topHashtags: { tag: string; count: number }[];
  postsByType: Record<PostType, number>;
  postsByMonth: { month: string; count: number }[];
  bestPerformingPost?: Post;
}
