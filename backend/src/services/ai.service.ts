import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';
import { templates } from '../data/store';
import { brandService } from './brand.service';
import { resolveAiCredentials } from './organizationCredentials.service';
import type { ResolvedAiCredentials } from '../models/integration.model';
import {
  GeneratePostDto,
  GeneratePostResponse,
  GenerateImageDto,
  GenerateImageResponse,
  PostType,
} from '../models/post.model';
import { saveImageFromBuffer, saveImageFromUrl, saveMockImage } from '../utils/images';

type AIProvider = 'gemini' | 'openai' | 'mock';

const MOCK_CONTENT: Record<PostType, string[]> = {
  promocion: [
    '🚀 En Sistek Honduras llevamos la tecnología al siguiente nivel. Ofrecemos soluciones integrales de infraestructura, redes y soporte técnico para empresas hondureñas que buscan crecer.',
    '💼 Tu aliado tecnológico en Honduras. Desde consultoría IT hasta implementación de sistemas, Sistek Honduras transforma la manera en que tu empresa opera.',
  ],
  tip: [
    '💡 Tip del día: Mantén tu software actualizado. Las actualizaciones no solo traen nuevas funciones, sino parches de seguridad críticos. ¿Necesitas ayuda? Sistek Honduras te asesora.',
    '🔒 Activa la autenticación de dos factores (2FA) en todas tus cuentas empresariales. Es la barrera más efectiva contra accesos no autorizados.',
  ],
  anuncio: [
    '🎉 ¡Novedad en Sistek Honduras! Lanzamos nuestro nuevo servicio de monitoreo de redes 24/7. Mantén tu infraestructura bajo control con alertas en tiempo real.',
    '📢 Presentamos soluciones en la nube diseñadas para PYMEs hondureñas. Migración segura, escalable y con soporte local.',
  ],
  testimonio: [
    '⭐ "Sistek Honduras transformó nuestra infraestructura. Pasamos de caídas constantes a un 99.9% de uptime." — Cliente satisfecho, San Pedro Sula.',
    '💬 "El soporte de Sistek es excepcional. Responden en minutos y siempre encuentran la solución." — Gerente IT, Tegucigalpa.',
  ],
  detras_camaras: [
    '👥 Detrás de cada solución hay un equipo apasionado. Conoce a los ingenieros de Sistek Honduras trabajando para impulsar tu negocio.',
    '☕ Lunes de planificación en Sistek Honduras: diseñando las mejores soluciones tecnológicas para nuestros clientes.',
  ],
  oferta: [
    '🔥 ¡Oferta especial! Descuento en auditorías de ciberseguridad este mes. Protege tu empresa con Sistek Honduras. Cupos limitados.',
    '🎁 Consultoría IT gratuita de 2 horas para nuevos clientes. Descubre cómo optimizar tu infraestructura tecnológica.',
  ],
  engagement: [
    '❓ ¿Cuál es el mayor desafío tecnológico de tu empresa? Cuéntanos en los comentarios. En Sistek Honduras tenemos soluciones para cada reto.',
    '🤔 ¿Tu empresa tiene un plan de respaldo de datos? Si no, es hora de actuar. Comparte tu experiencia en los comentarios.',
  ],
  caso_exito: [
    '📊 Caso de éxito: Empresa retail redujo costos de TI en 35% tras migrar con Sistek Honduras. Resultados en 90 días.',
    '🏆 Hospital regional logró 99.99% de disponibilidad en sistemas críticos con nuestras soluciones de redundancia.',
  ],
};

const DEFAULT_HASHTAGS = [
  '#SistekHonduras',
  '#TecnologiaHN',
  '#Innovacion',
  '#EmpresasHonduras',
];

function resolvePlatformProvider(): AIProvider {
  if (process.env.GEMINI_API_KEY?.trim()) return 'gemini';
  if (process.env.OPENAI_API_KEY?.trim()) return 'openai';
  return 'mock';
}

const TONE_HINTS: Record<string, string> = {
  profesional: 'claro, confiable y orientado a soluciones para empresas',
  amigable: 'cercano, accesible y conversacional',
  tecnico: 'preciso, con autoridad especializada y terminología IT',
  inspirador: 'motivador, visionario y orientado al crecimiento',
};

async function buildTextPrompt(dto: GeneratePostDto, organizationId: string): Promise<string> {
  const template = templates.find((t) => t.type === dto.type);
  const brand = await brandService.get(organizationId);
  const tone = dto.tone ?? brand.tone;
  const toneHint = TONE_HINTS[tone] ?? tone;

  return `Eres el community manager de ${brand.companyName}, una empresa de tecnología en Honduras.
Genera un post de tipo "${dto.type}" sobre el tema: "${dto.topic}".

Tono de voz: ${tone} (${toneHint}).
Eslogan de marca: ${brand.tagline}.
Guía de voz de la marca (síguela al redactar el contenido): ${brand.voiceGuidelines}
${template ? `Ejemplo de referencia del tipo de post: ${template.examples[0]}` : ''}
${template?.tone ? `Estilo sugerido para este tipo de contenido: ${template.tone}.` : ''}

Redacta en español para Facebook e Instagram. El post debe sonar coherente con el tono y la guía de voz indicados.

Responde SOLO en JSON con este formato:
{"content": "texto del post en español", "hashtags": ["#tag1", "#tag2"], "suggestedTime": "HH:MM", "cta": "llamada a la acción"}`;
}

async function buildImagePrompt(dto: GenerateImageDto, organizationId: string): Promise<string> {
  const brand = await brandService.get(organizationId);
  return `Professional social media marketing image for ${brand.companyName}, a technology company in Honduras.
Post type: ${dto.type}. Topic: ${dto.topic}.
${dto.content ? `Context: ${dto.content}` : ''}
Style: modern, clean, corporate technology aesthetic. Colors inspired by blue (#0066CC) and cyan (#00A3E0).
No text overlays, no logos, no watermarks. Photorealistic or high-quality illustration suitable for Facebook and Instagram.`;
}

export function getAIProviderInfo(): { provider: AIProvider; textModel: string; imageModel: string } {
  const provider = resolvePlatformProvider();
  if (provider === 'gemini') {
    return {
      provider,
      textModel: process.env.GEMINI_TEXT_MODEL ?? 'gemini-2.0-flash',
      imageModel: process.env.GEMINI_IMAGE_MODEL ?? 'imagen-4.0-fast-generate-001',
    };
  }
  if (provider === 'openai') {
    return { provider, textModel: 'gpt-4o-mini', imageModel: 'dall-e-3' };
  }
  return { provider, textModel: 'mock', imageModel: 'mock' };
}

export class AIService {
  async generate(dto: GeneratePostDto, organizationId: string): Promise<GeneratePostResponse> {
    const credentials = await resolveAiCredentials(organizationId);

    if (credentials.provider === 'gemini') {
      try {
        const result = await this.generateWithGemini(dto, organizationId, credentials);
        return { ...result, mock: false };
      } catch (error) {
        console.warn('Gemini texto falló, usando mock:', error);
        return {
          ...this.generateMock(dto),
          mock: true,
          warning:
            'Gemini no disponible (cuota o acceso denegado). Revisa facturación en Google AI Studio. Mostrando contenido de ejemplo.',
        };
      }
    }
    if (credentials.provider === 'openai') {
      try {
        const result = await this.generateWithOpenAI(dto, organizationId, credentials);
        return { ...result, mock: false };
      } catch (error) {
        console.warn('OpenAI texto falló, usando mock:', error);
        return {
          ...this.generateMock(dto),
          mock: true,
          warning: 'OpenAI no disponible. Mostrando contenido de ejemplo.',
        };
      }
    }
    return { ...this.generateMock(dto), mock: true };
  }

  async generateImage(dto: GenerateImageDto, organizationId: string): Promise<GenerateImageResponse> {
    const credentials = await resolveAiCredentials(organizationId);

    if (credentials.provider === 'gemini') {
      try {
        return await this.generateImageWithGemini(dto, organizationId, credentials);
      } catch (error) {
        console.warn('Gemini imagen falló, usando mock:', error);
        return await this.generateImageMock(dto, organizationId);
      }
    }
    if (credentials.provider === 'openai') {
      try {
        return await this.generateImageWithOpenAI(dto, organizationId, credentials);
      } catch (error) {
        console.warn('OpenAI imagen falló, usando mock:', error);
        return await this.generateImageMock(dto, organizationId);
      }
    }
    return await this.generateImageMock(dto, organizationId);
  }

  private getGeminiTextModels(preferred?: string): string[] {
    const defaults = ['gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];
    if (!preferred) return defaults;
    return [preferred, ...defaults.filter((m) => m !== preferred)];
  }

  private async generateWithGemini(
    dto: GeneratePostDto,
    organizationId: string,
    credentials: ResolvedAiCredentials,
  ): Promise<GeneratePostResponse> {
    const errors: string[] = [];
    const gemini = new GoogleGenerativeAI(credentials.geminiApiKey!);

    for (const modelName of this.getGeminiTextModels(credentials.geminiTextModel)) {
      try {
        const model = gemini.getGenerativeModel({
          model: modelName,
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.8,
          },
        });

        const result = await model.generateContent(await buildTextPrompt(dto, organizationId));
        const raw = result.response.text() || '{}';
        return JSON.parse(raw) as GeneratePostResponse;
      } catch (error) {
        errors.push(`${modelName}: ${String(error)}`);
      }
    }

    throw new Error(errors.join(' | '));
  }

  private async generateWithOpenAI(
    dto: GeneratePostDto,
    organizationId: string,
    credentials: ResolvedAiCredentials,
  ): Promise<GeneratePostResponse> {
    const openai = new OpenAI({ apiKey: credentials.openaiApiKey! });
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: await buildTextPrompt(dto, organizationId) }],
      response_format: { type: 'json_object' },
      temperature: 0.8,
    });

    const raw = completion.choices[0]?.message?.content ?? '{}';
    return JSON.parse(raw) as GeneratePostResponse;
  }

  private async generateImageWithGemini(
    dto: GenerateImageDto,
    organizationId: string,
    credentials: ResolvedAiCredentials,
  ): Promise<GenerateImageResponse> {
    const modelName = credentials.geminiImageModel;
    const apiKey = credentials.geminiApiKey!;
    const prompt = await buildImagePrompt(dto, organizationId);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:predict`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio: '1:1' },
        }),
      }
    );

    const data = (await response.json()) as {
      predictions?: Array<{ bytesBase64Encoded?: string; mimeType?: string }>;
      error?: { message?: string };
    };

    if (!response.ok || data.error) {
      throw new Error(data.error?.message ?? `Error Imagen Gemini (${response.status})`);
    }

    const base64 = data.predictions?.[0]?.bytesBase64Encoded;
    if (!base64) {
      throw new Error('Gemini no devolvió imagen');
    }

    const imageUrl = saveImageFromBuffer(Buffer.from(base64, 'base64'));
    return { imageUrl, mock: false };
  }

  private async generateImageWithOpenAI(
    dto: GenerateImageDto,
    organizationId: string,
    credentials: ResolvedAiCredentials,
  ): Promise<GenerateImageResponse> {
    const openai = new OpenAI({ apiKey: credentials.openaiApiKey! });
    const response = await openai.images.generate({
      model: 'dall-e-3',
      prompt: await buildImagePrompt(dto, organizationId),
      n: 1,
      size: '1024x1024',
      quality: 'standard',
    });

    const tempUrl = response.data?.[0]?.url;
    if (!tempUrl) {
      throw new Error('OpenAI no devolvió URL de imagen');
    }

    const imageUrl = await saveImageFromUrl(tempUrl);
    return { imageUrl, mock: false };
  }

  private generateMock(dto: GeneratePostDto): GeneratePostResponse {
    const template = templates.find((t) => t.type === dto.type);
    const mockTexts = MOCK_CONTENT[dto.type] ?? MOCK_CONTENT.tip;
    const baseContent = mockTexts[Math.floor(Math.random() * mockTexts.length)];

    const content = dto.topic
      ? `${baseContent}\n\n📌 Tema: ${dto.topic}`
      : baseContent;

    const hashtags = template?.suggestedHashtags ?? DEFAULT_HASHTAGS;

    return {
      content,
      hashtags: hashtags.slice(0, 5),
      suggestedTime: template?.bestTime?.split(',')[0]?.trim() ?? '09:00 AM',
      cta: template?.cta ?? 'Contáctanos para más información',
    };
  }

  private async generateImageMock(dto: GenerateImageDto, organizationId: string): Promise<GenerateImageResponse> {
    const brand = await brandService.get(organizationId);
    const imageUrl = saveMockImage(dto.topic, brand.companyName);
    return { imageUrl, mock: true };
  }
}

export const aiService = new AIService();
