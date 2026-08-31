export type PostType =
  | 'promocion'
  | 'tip'
  | 'anuncio'
  | 'testimonio'
  | 'detras_camaras'
  | 'oferta'
  | 'engagement'
  | 'caso_exito';

export type PostStatus = 'draft' | 'scheduled' | 'published' | 'failed';

export interface Post {
  id: string;
  type: PostType;
  content: string;
  hashtags: string[];
  imageUrl?: string;
  status: PostStatus;
  scheduledAt?: string;
  publishedAt?: string;
  metaPostId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePostDto {
  type: PostType;
  content: string;
  hashtags?: string[];
  imageUrl?: string;
  status?: PostStatus;
}

export interface UpdatePostDto {
  type?: PostType;
  content?: string;
  hashtags?: string[];
  imageUrl?: string;
  status?: PostStatus;
  scheduledAt?: string;
  publishedAt?: string;
  metaPostId?: string;
}

export interface GeneratePostDto {
  type: PostType;
  topic: string;
  tone?: string;
}

export interface GeneratePostResponse {
  content: string;
  hashtags: string[];
  suggestedTime: string;
  cta: string;
  mock?: boolean;
  warning?: string;
}

export interface GenerateImageDto {
  type: PostType;
  topic: string;
  content?: string;
}

export interface GenerateImageResponse {
  imageUrl: string;
  mock: boolean;
}

export interface SchedulePostDto {
  postId: string;
  scheduledAt: string;
  platform: 'facebook' | 'instagram' | 'both';
}
