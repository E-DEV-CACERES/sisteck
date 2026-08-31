import type { PlanId, SubscriptionStatus } from '../lib/plans';

export interface OrganizationBilling {
  id: string;
  name: string;
  slug: string;
  plan: PlanId;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  subscriptionStatus: SubscriptionStatus;
  trialEndsAt?: string;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UsageRecord {
  organizationId: string;
  period: string;
  postsGenerated: number;
  imagesGenerated: number;
  postsPublished: number;
}

export interface UsageSummary {
  period: string;
  plan: PlanId;
  planName: string;
  subscriptionStatus: SubscriptionStatus;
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

export interface CheckoutResponse {
  url: string;
}

export interface PortalResponse {
  url: string;
}
