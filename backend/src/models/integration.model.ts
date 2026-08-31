export interface MetaIntegrationUpdate {
  pageAccessToken?: string;
  pageId?: string;
  igUserId?: string;
}

export interface MetaIntegrationView {
  connected: boolean;
  pageId: string;
  igUserId: string;
  pageAccessToken: string;
  pageAccessTokenConfigured: boolean;
  connectedAt?: string;
  oauthEnabled: boolean;
}

export interface AiIntegrationUpdate {
  usePlatformKeys?: boolean;
  geminiApiKey?: string;
  openaiApiKey?: string;
  geminiTextModel?: string;
  geminiImageModel?: string;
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

export interface ResolvedMetaCredentials {
  pageAccessToken: string;
  pageId: string;
  igUserId: string;
}

export interface ResolvedAiCredentials {
  provider: 'gemini' | 'openai' | 'mock';
  geminiApiKey?: string;
  openaiApiKey?: string;
  geminiTextModel: string;
  geminiImageModel: string;
}
