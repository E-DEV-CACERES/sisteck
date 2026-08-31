export type ScheduledPostStatus = 'pending' | 'processing' | 'published' | 'failed';
export type Platform = 'facebook' | 'instagram' | 'both';

export interface ScheduledPost {
  id: string;
  postId: string;
  scheduledAt: string;
  platform: Platform;
  status: ScheduledPostStatus;
  errorMessage?: string;
  createdAt: string;
}
