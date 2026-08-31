import { organizationRepository } from '../db/repositories/organization.repository';
import { usageRepository } from '../db/repositories/usage.repository';
import {
  PLAN_DEFINITIONS,
  currentPeriod,
  getPlanLimits,
  isUnlimited,
} from '../lib/plans';
import type { UsageSummary } from '../models/billing.model';

export interface LimitCheckResult {
  allowed: boolean;
  message?: string;
  usage: UsageSummary['usage'];
  limits: UsageSummary['limits'];
}

export class UsageService {
  async getSummary(organizationId: string): Promise<UsageSummary> {
    const org = await organizationRepository.findBillingById(organizationId);
    if (!org) {
      throw new Error('Organización no encontrada');
    }

    const period = currentPeriod();
    const usage = await usageRepository.getOrCreate(organizationId, period);
    const limits = getPlanLimits(org.plan);

    return {
      period,
      plan: org.plan,
      planName: PLAN_DEFINITIONS[org.plan].name,
      subscriptionStatus: org.subscriptionStatus,
      limits,
      usage: {
        postsGenerated: usage.postsGenerated,
        imagesGenerated: usage.imagesGenerated,
        postsPublished: usage.postsPublished,
      },
      canUpgrade: org.plan === 'free',
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    };
  }

  async checkTextGeneration(organizationId: string): Promise<LimitCheckResult> {
    return this.checkLimit(organizationId, 'postsGenerated', 'posts de IA');
  }

  async checkImageGeneration(organizationId: string): Promise<LimitCheckResult> {
    return this.checkLimit(organizationId, 'imagesGenerated', 'imágenes IA');
  }

  async recordTextGeneration(organizationId: string): Promise<void> {
    await usageRepository.increment(organizationId, 'posts_generated');
  }

  async recordImageGeneration(organizationId: string): Promise<void> {
    await usageRepository.increment(organizationId, 'images_generated');
  }

  async recordPublish(organizationId: string): Promise<void> {
    await usageRepository.increment(organizationId, 'posts_published');
  }

  private async checkLimit(
    organizationId: string,
    field: 'postsGenerated' | 'imagesGenerated',
    label: string,
  ): Promise<LimitCheckResult> {
    const summary = await this.getSummary(organizationId);
    const limit = summary.limits[field];
    const used = summary.usage[field];

    if (isUnlimited(limit)) {
      return { allowed: true, usage: summary.usage, limits: summary.limits };
    }

    if (used >= limit) {
      const planName = summary.planName;
      return {
        allowed: false,
        message: `Límite mensual de ${label} alcanzado (${used}/${limit}) en plan ${planName}. Actualiza a Pro para más cuota.`,
        usage: summary.usage,
        limits: summary.limits,
      };
    }

    return { allowed: true, usage: summary.usage, limits: summary.limits };
  }
}

export const usageService = new UsageService();
