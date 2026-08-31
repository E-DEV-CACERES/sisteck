import { Post } from '../models/post.model';
import { Platform } from '../models/scheduled-post.model';
import { resolveMetaCredentials } from './organizationCredentials.service';

const GRAPH_API = 'https://graph.facebook.com/v19.0';

interface GraphError {
  message: string;
  type?: string;
  code?: number;
}

interface GraphResponse {
  id?: string;
  error?: GraphError;
}

export interface PublishResult {
  success: boolean;
  metaPostId?: string;
  error?: string;
}

export class MetaService {
  async isConfigured(organizationId: string): Promise<boolean> {
    return (await resolveMetaCredentials(organizationId)) !== null;
  }

  async publish(post: Post, platform: Platform, organizationId: string): Promise<PublishResult> {
    const credentials = await resolveMetaCredentials(organizationId);
    if (!credentials) {
      return {
        success: false,
        error: 'Meta API no configurada. Conecta tu página en Configuración → Integraciones.',
      };
    }

    const message = this.formatMessage(post);

    try {
      if (platform === 'facebook' || platform === 'both') {
        const fbResult = await this.publishToFacebook(message, credentials);
        if (!fbResult.success) return fbResult;

        if (platform === 'facebook') {
          return fbResult;
        }
      }

      if (platform === 'instagram' || platform === 'both') {
        if (!credentials.igUserId) {
          return { success: false, error: 'META_IG_USER_ID no configurado' };
        }
        if (!post.imageUrl) {
          return { success: false, error: 'Instagram requiere imageUrl con una URL pública accesible' };
        }

        return this.publishToInstagram(message, post.imageUrl, credentials);
      }

      return { success: false, error: 'Plataforma no soportada' };
    } catch (error) {
      return { success: false, error: String(error) };
    }
  }

  private formatMessage(post: Post): string {
    const tags = post.hashtags.length > 0 ? post.hashtags.join(' ') : '';
    return tags ? `${post.content}\n\n${tags}` : post.content;
  }

  private async publishToFacebook(
    message: string,
    credentials: { pageAccessToken: string; pageId: string },
  ): Promise<PublishResult> {
    const response = await fetch(`${GRAPH_API}/${credentials.pageId}/feed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, access_token: credentials.pageAccessToken }),
    });

    const data = (await response.json()) as GraphResponse;
    if (!response.ok || data.error) {
      return { success: false, error: data.error?.message ?? 'Error al publicar en Facebook' };
    }

    return { success: true, metaPostId: data.id };
  }

  private async publishToInstagram(
    caption: string,
    imageUrl: string,
    credentials: { pageAccessToken: string; igUserId: string },
  ): Promise<PublishResult> {
    const createResponse = await fetch(`${GRAPH_API}/${credentials.igUserId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        caption,
        image_url: imageUrl,
        access_token: credentials.pageAccessToken,
      }),
    });

    const createData = (await createResponse.json()) as GraphResponse;
    if (!createResponse.ok || createData.error || !createData.id) {
      return {
        success: false,
        error: createData.error?.message ?? 'Error al crear media en Instagram',
      };
    }

    await this.sleep(5000);

    const publishResponse = await fetch(`${GRAPH_API}/${credentials.igUserId}/media_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        creation_id: createData.id,
        access_token: credentials.pageAccessToken,
      }),
    });

    const publishData = (await publishResponse.json()) as GraphResponse;
    if (!publishResponse.ok || publishData.error) {
      return {
        success: false,
        error: publishData.error?.message ?? 'Error al publicar en Instagram',
      };
    }

    return { success: true, metaPostId: publishData.id };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const metaService = new MetaService();
