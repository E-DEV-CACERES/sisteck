export interface AppConfig {
  schedulerCron: string;
}

export interface AppConfigUpdate {
  schedulerCron?: string;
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
