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

export interface Template {
  id: string;
  type: PostType;
  name: string;
  description: string;
  examples: string[];
  suggestedHashtags: string[];
  bestTime: string;
  cta: string;
  tone: string;
}

export type BrandTone = 'profesional' | 'amigable' | 'tecnico' | 'inspirador';

export interface BrandConfig {
  companyName: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  logoUrl?: string;
  tone: BrandTone;
  voiceGuidelines: string;
}

export interface GeneratePostResponse {
  content: string;
  hashtags: string[];
  suggestedTime: string;
  cta: string;
  mock?: boolean;
  warning?: string;
}

export interface GenerateImageResponse {
  imageUrl: string;
  mock: boolean;
}

export interface ScheduledPost {
  id: string;
  postId: string;
  scheduledAt: string;
  platform: Platform;
  status: string;
  createdAt: string;
}

export type Platform = 'facebook' | 'instagram' | 'both';

export interface PublishPostResponse {
  published: boolean;
  metaPostId?: string;
  post: Post;
}

export interface Analytics {
  totalPosts: number;
  publishedPosts: number;
  scheduledPosts: number;
  draftPosts: number;
  engagementRate: number;
  topHashtags: { tag: string; count: number }[];
  postsByType: Record<string, number>;
  postsByMonth: { month: string; count: number }[];
}

export interface AppConfig {
  schedulerCron: string;
}

export interface AppConfigStatus {
  aiProvider: 'gemini' | 'openai' | 'mock';
  aiTextModel: string;
  aiImageModel: string;
  metaConfigured: boolean;
  schedulerCron: string;
  platformKeysAvailable: boolean;
}

export interface AppConfigResponse {
  config: AppConfig;
  status: AppConfigStatus;
}

export type AppConfigUpdate = Partial<{
  schedulerCron: string;
}>;

export interface MetaIntegrationView {
  connected: boolean;
  pageId: string;
  igUserId: string;
  pageAccessToken: string;
  pageAccessTokenConfigured: boolean;
  connectedAt?: string;
  oauthEnabled: boolean;
}

export interface MetaOAuthPageOption {
  id: string;
  name: string;
  hasInstagram: boolean;
}

export interface AiIntegrationView {
  usePlatformKeys: boolean;
  geminiApiKey: string;
  geminiApiKeyConfigured: boolean;
  openaiApiKey: string;
  openaiApiKeyConfigured: boolean;
  geminiTextModel: string;
  geminiImageModel: string;
  provider: 'gemini' | 'openai' | 'mock';
  textModel: string;
  imageModel: string;
}

export interface IntegrationsResponse {
  meta: MetaIntegrationView;
  ai: AiIntegrationView;
  canEdit: boolean;
}

export type MetaIntegrationUpdate = Partial<{
  pageAccessToken: string;
  pageId: string;
  igUserId: string;
}>;

export type AiIntegrationUpdate = Partial<{
  usePlatformKeys: boolean;
  geminiApiKey: string;
  openaiApiKey: string;
  geminiTextModel: string;
  geminiImageModel: string;
}>;

export type PlanId = 'free' | 'pro' | 'enterprise';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  priceLabel: string;
  priceMonthly: number;
  limits: {
    postsGenerated: number;
    imagesGenerated: number;
    maxMembers: number;
    metaAccounts: number;
  };
  features: string[];
  available: boolean;
}

export interface UsageSummary {
  period: string;
  plan: PlanId;
  planName: string;
  subscriptionStatus: string;
  limits: {
    postsGenerated: number;
    imagesGenerated: number;
    maxMembers: number;
    metaAccounts: number;
  };
  usage: {
    postsGenerated: number;
    imagesGenerated: number;
    postsPublished: number;
  };
  canUpgrade: boolean;
  stripeConfigured: boolean;
}

export const POST_TYPE_LABELS: Record<PostType, string> = {
  promocion: 'Promoción de Servicios',
  tip: 'Tip Tecnológico',
  anuncio: 'Anuncio / Novedad',
  testimonio: 'Testimonio de Cliente',
  detras_camaras: 'Detrás de Cámaras',
  oferta: 'Oferta Especial',
  engagement: 'Pregunta Engagement',
  caso_exito: 'Caso de Éxito',
};

export const POST_STATUS_LABELS: Record<PostStatus, string> = {
  draft: 'Borrador',
  scheduled: 'Programado',
  published: 'Publicado',
  failed: 'Fallido',
};
