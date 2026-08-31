import { integrationRepository } from '../db/repositories/integration.repository';
import { metaOAuthSessionRepository, type MetaOAuthPageOption } from '../db/repositories/metaOAuthSession.repository';
import { signMetaOAuthState, verifyMetaOAuthState, type MetaOAuthState } from '../lib/meta-oauth-state';
import { logger } from '../lib/logger';

const GRAPH_API = 'https://graph.facebook.com/v19.0';

const OAUTH_SCOPES = [
  'pages_show_list',
  'pages_manage_posts',
  'pages_read_engagement',
  'instagram_basic',
  'instagram_content_publish',
].join(',');

interface GraphErrorResponse {
  error?: { message: string };
}

interface TokenResponse extends GraphErrorResponse {
  access_token?: string;
}

interface PageAccount {
  id: string;
  name: string;
  access_token: string;
  instagram_business_account?: { id: string };
}

interface PagesResponse extends GraphErrorResponse {
  data?: PageAccount[];
}

interface InstagramFieldResponse extends GraphErrorResponse {
  instagram_business_account?: { id: string };
}

function isOAuthConfigured(): boolean {
  return Boolean(process.env.META_APP_ID?.trim() && process.env.META_APP_SECRET?.trim());
}

function getRedirectUri(): string {
  const configured = process.env.META_REDIRECT_URI?.trim();
  if (configured) return configured;

  const apiBase = process.env.API_BASE_URL?.trim() || `http://localhost:${process.env.PORT ?? '3001'}`;
  return `${apiBase.replace(/\/$/, '')}/api/integrations/meta/callback`;
}

function getFrontendUrl(): string {
  return (process.env.FRONTEND_URL ?? 'http://localhost:5173').replace(/\/$/, '');
}

function redirectPath(returnTo: MetaOAuthState['returnTo']): string {
  return returnTo === 'onboarding' ? '/onboarding' : '/app/configuracion';
}

async function graphGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`${GRAPH_API}${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url);
  const data = (await response.json()) as T & GraphErrorResponse;
  if (!response.ok || data.error) {
    throw new Error(data.error?.message ?? 'Error en Meta Graph API');
  }
  return data;
}

export class MetaOAuthService {
  oauthEnabled(): boolean {
    return isOAuthConfigured();
  }

  getConnectUrl(state: MetaOAuthState): string {
    if (!isOAuthConfigured()) {
      throw new Error('OAuth de Meta no configurado en el servidor');
    }

    const params = new URLSearchParams({
      client_id: process.env.META_APP_ID!.trim(),
      redirect_uri: getRedirectUri(),
      state: signMetaOAuthState(state),
      scope: OAUTH_SCOPES,
      response_type: 'code',
    });

    return `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`;
  }

  async handleCallback(code: string, state: string): Promise<string> {
    const parsedState = verifyMetaOAuthState(state);
    if (!parsedState) {
      return `${getFrontendUrl()}${redirectPath('settings')}?meta=error&message=${encodeURIComponent('Estado OAuth inválido o expirado')}`;
    }

    if (!isOAuthConfigured()) {
      return `${getFrontendUrl()}${redirectPath(parsedState.returnTo)}?meta=error&message=${encodeURIComponent('OAuth no configurado')}`;
    }

    try {
      await metaOAuthSessionRepository.purgeExpired();

      const shortTokenData = await graphGet<TokenResponse>('/oauth/access_token', {
        client_id: process.env.META_APP_ID!.trim(),
        client_secret: process.env.META_APP_SECRET!.trim(),
        redirect_uri: getRedirectUri(),
        code,
      });

      if (!shortTokenData.access_token) {
        throw new Error('Meta no devolvió access token');
      }

      const longTokenData = await graphGet<TokenResponse>('/oauth/access_token', {
        grant_type: 'fb_exchange_token',
        client_id: process.env.META_APP_ID!.trim(),
        client_secret: process.env.META_APP_SECRET!.trim(),
        fb_exchange_token: shortTokenData.access_token,
      });

      const userToken = longTokenData.access_token ?? shortTokenData.access_token;
      const pages = await this.fetchPages(userToken);

      if (pages.length === 0) {
        throw new Error('No se encontraron páginas de Facebook en tu cuenta');
      }

      if (pages.length === 1) {
        await this.savePage(parsedState.organizationId, userToken, pages[0]!.id);
        return `${getFrontendUrl()}${redirectPath(parsedState.returnTo)}?meta=connected`;
      }

      const sessionId = await metaOAuthSessionRepository.create(
        parsedState.organizationId,
        userToken,
        pages.map((page) => ({
          id: page.id,
          name: page.name,
          hasInstagram: Boolean(page.hasInstagram),
        })),
      );

      const base = redirectPath(parsedState.returnTo);
      return `${getFrontendUrl()}${base}?meta_session=${sessionId}`;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al conectar Meta';
      logger.error({ err: error }, 'Falló callback OAuth Meta');
      return `${getFrontendUrl()}${redirectPath(parsedState.returnTo)}?meta=error&message=${encodeURIComponent(message)}`;
    }
  }

  private async fetchPages(userToken: string): Promise<Array<MetaOAuthPageOption & { accessToken?: string }>> {
    const data = await graphGet<PagesResponse>('/me/accounts', {
      access_token: userToken,
      fields: 'id,name,access_token,instagram_business_account',
    });

    const pages = data.data ?? [];
    const enriched: Array<MetaOAuthPageOption & { accessToken?: string }> = [];

    for (const page of pages) {
      let hasInstagram = Boolean(page.instagram_business_account?.id);
      if (!hasInstagram) {
        const detail = await graphGet<InstagramFieldResponse>(`/${page.id}`, {
          access_token: page.access_token,
          fields: 'instagram_business_account',
        });
        hasInstagram = Boolean(detail.instagram_business_account?.id);
      }

      enriched.push({
        id: page.id,
        name: page.name,
        hasInstagram,
        accessToken: page.access_token,
      });
    }

    return enriched;
  }

  private async resolvePageToken(userToken: string, pageId: string): Promise<{
    pageId: string;
    pageAccessToken: string;
    igUserId: string;
  }> {
    const data = await graphGet<PagesResponse>('/me/accounts', {
      access_token: userToken,
      fields: 'id,name,access_token,instagram_business_account',
    });

    const page = data.data?.find((item) => item.id === pageId);
    if (!page) {
      throw new Error('Página no encontrada en tu cuenta de Meta');
    }

    let igUserId = page.instagram_business_account?.id ?? '';
    if (!igUserId) {
      const detail = await graphGet<InstagramFieldResponse>(`/${page.id}`, {
        access_token: page.access_token,
        fields: 'instagram_business_account',
      });
      igUserId = detail.instagram_business_account?.id ?? '';
    }

    return {
      pageId: page.id,
      pageAccessToken: page.access_token,
      igUserId,
    };
  }

  async savePage(organizationId: string, userToken: string, pageId: string): Promise<void> {
    const resolved = await this.resolvePageToken(userToken, pageId);
    await integrationRepository.upsertMeta(organizationId, {
      pageId: resolved.pageId,
      igUserId: resolved.igUserId,
      accessToken: resolved.pageAccessToken,
    });
  }

  async getSession(sessionId: string, organizationId: string): Promise<MetaOAuthPageOption[] | null> {
    const session = await metaOAuthSessionRepository.findById(sessionId, organizationId);
    return session?.pages ?? null;
  }

  async completeSession(sessionId: string, organizationId: string, pageId: string): Promise<void> {
    const session = await metaOAuthSessionRepository.findById(sessionId, organizationId);
    if (!session) {
      throw new Error('Sesión OAuth expirada. Vuelve a conectar Meta.');
    }

    const selected = session.pages.find((page) => page.id === pageId);
    if (!selected) {
      throw new Error('Página no válida');
    }

    await this.savePage(organizationId, session.userAccessToken, pageId);
    await metaOAuthSessionRepository.delete(sessionId, organizationId);
  }
}

export const metaOAuthService = new MetaOAuthService();
