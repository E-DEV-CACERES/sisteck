import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type {
  Post,
  Template,
  BrandConfig,
  GeneratePostResponse,
  GenerateImageResponse,
  ScheduledPost,
  Analytics,
  PostType,
  Platform,
  PublishPostResponse,
  AppConfigResponse,
  AppConfigUpdate,
  IntegrationsResponse,
  MetaIntegrationUpdate,
  AiIntegrationUpdate,
  MetaOAuthPageOption,
  PlanDefinition,
  UsageSummary,
} from '@/types';
import type { AuthResponse } from '@/types/auth';
import type { OrganizationSummary } from '@/types/organization';
import type {
  CreateInvitationPayload,
  CreateInvitationResponse,
  InvitePreview,
  TeamInvitation,
  TeamMember,
  TeamSeats,
} from '@/types/team';
import { useAuthStore } from '@/stores/auth';

const apiBase = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/api`
  : '/api';

const api = axios.create({
  baseURL: apiBase,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

type RetryConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let refreshPromise: Promise<AuthResponse | null> | null = null;

export function setupApiAuth(): void {
  api.interceptors.request.use((config) => {
    const authStore = useAuthStore();
    if (authStore.accessToken) {
      config.headers.Authorization = `Bearer ${authStore.accessToken}`;
    }
    return config;
  });

  api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const config = error.config as RetryConfig | undefined;
      const isAuthRoute = config?.url?.includes('/auth/login')
        || config?.url?.includes('/auth/register')
        || config?.url?.includes('/auth/refresh');

      if (error.response?.status !== 401 || !config || config._retry || isAuthRoute) {
        return Promise.reject(error);
      }

      config._retry = true;
      const authStore = useAuthStore();

      if (!refreshPromise) {
        refreshPromise = api.post<AuthResponse>('/auth/refresh')
          .then((res) => {
            authStore.accessToken = res.data.accessToken;
            authStore.user = res.data.user;
            return res.data;
          })
          .catch(() => {
            authStore.clearAuth();
            return null;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const refreshed = await refreshPromise;
      if (!refreshed?.accessToken) {
        return Promise.reject(error);
      }

      config.headers.Authorization = `Bearer ${refreshed.accessToken}`;
      return api(config);
    },
  );
}

export const postsApi = {
  getAll: () => api.get<Post[]>('/posts').then((r) => r.data),
  getById: (id: string) => api.get<Post>(`/posts/${id}`).then((r) => r.data),
  create: (data: Partial<Post>) => api.post<Post>('/posts', data).then((r) => r.data),
  update: (id: string, data: Partial<Post>) => api.put<Post>(`/posts/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/posts/${id}`),
  generate: (data: { type: PostType; topic: string; tone?: string }) =>
    api.post<GeneratePostResponse>('/posts/generate', data).then((r) => r.data),
  generateImage: (data: { type: PostType; topic: string; content?: string }) =>
    api.post<GenerateImageResponse>('/posts/generate-image', data).then((r) => r.data),
  schedule: (data: { postId: string; scheduledAt: string; platform: string }) =>
    api.post<ScheduledPost>('/posts/schedule', data).then((r) => r.data),
  getScheduled: () => api.get<ScheduledPost[]>('/posts/scheduled').then((r) => r.data),
  publish: (id: string, platform: Platform) =>
    api.post<PublishPostResponse>(`/posts/${id}/publish`, { platform }).then((r) => r.data),
};

export const templatesApi = {
  getAll: (type?: PostType) =>
    api.get<Template[]>('/templates', { params: type ? { type } : {} }).then((r) => r.data),
  getById: (id: string) => api.get<Template>(`/templates/${id}`).then((r) => r.data),
};

export const brandApi = {
  get: () => api.get<BrandConfig>('/brand').then((r) => r.data),
  update: (data: Partial<BrandConfig>) => api.put<BrandConfig>('/brand', data).then((r) => r.data),
};

export const hashtagsApi = {
  suggest: (topic: string) =>
    api.get<{ topic: string; hashtags: string[] }>('/hashtags/suggest', { params: { topic } }).then((r) => r.data),
};

export const analyticsApi = {
  get: () => api.get<Analytics>('/analytics').then((r) => r.data),
};

export const configApi = {
  get: () => api.get<AppConfigResponse>('/config').then((r) => r.data),
  update: (data: AppConfigUpdate) => api.put<AppConfigResponse>('/config', data).then((r) => r.data),
};

export const integrationsApi = {
  get: () => api.get<IntegrationsResponse>('/integrations').then((r) => r.data),
  getMetaConnectUrl: (returnTo: 'settings' | 'onboarding' = 'settings') =>
    api.get<{ url: string }>('/integrations/meta/connect', { params: { returnTo } }).then((r) => r.data),
  getMetaOAuthSession: (sessionId: string) =>
    api.get<{ pages: MetaOAuthPageOption[] }>(`/integrations/meta/oauth-sessions/${sessionId}`).then((r) => r.data),
  completeMetaOAuthSession: (sessionId: string, pageId: string) =>
    api.post<{ meta: IntegrationsResponse['meta'] }>(
      `/integrations/meta/oauth-sessions/${sessionId}/complete`,
      { pageId },
    ).then((r) => r.data),
  updateMeta: (data: MetaIntegrationUpdate) =>
    api.put<{ meta: IntegrationsResponse['meta'] }>('/integrations/meta', data).then((r) => r.data),
  updateAi: (data: AiIntegrationUpdate) =>
    api.put<{ ai: IntegrationsResponse['ai'] }>('/integrations/ai', data).then((r) => r.data),
  disconnectMeta: () => api.delete('/integrations/meta'),
};

export const billingApi = {
  getPlans: () => api.get<{ plans: PlanDefinition[] }>('/billing/plans').then((r) => r.data),
  getUsage: () => api.get<UsageSummary>('/billing/usage').then((r) => r.data),
  checkout: () => api.post<{ url: string }>('/billing/checkout').then((r) => r.data),
  portal: () => api.post<{ url: string }>('/billing/portal').then((r) => r.data),
};

export const organizationsApi = {
  list: () => api.get<{ organizations: OrganizationSummary[] }>('/organizations').then((r) => r.data),
  switch: (organizationId: string) =>
    api.post<AuthResponse>('/organizations/switch', { organizationId }).then((r) => r.data),
  completeOnboarding: () => api.post<{ completed: boolean }>('/organizations/onboarding/complete'),
};

export const teamApi = {
  getMembers: () =>
    api.get<{ members: TeamMember[]; seats: TeamSeats }>('/team/members').then((r) => r.data),
  getInvitations: () =>
    api.get<{ invitations: TeamInvitation[] }>('/team/invitations').then((r) => r.data),
  createInvitation: (data: CreateInvitationPayload) =>
    api.post<CreateInvitationResponse>('/team/invitations', data).then((r) => r.data),
  cancelInvitation: (id: string) => api.delete(`/team/invitations/${id}`),
  previewInvite: (token: string) =>
    api.get<InvitePreview>(`/team/invites/preview/${token}`).then((r) => r.data),
  acceptInvitation: (token: string) =>
    api.post<AuthResponse>('/team/invitations/accept', { token }).then((r) => r.data),
  removeMember: (userId: string) => api.delete(`/team/members/${userId}`),
  updateMemberRole: (userId: string, role: CreateInvitationPayload['role']) =>
    api.patch(`/team/members/${userId}`, { role }),
};

export default api;
