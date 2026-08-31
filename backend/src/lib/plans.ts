export type PlanId = 'free' | 'pro' | 'enterprise';

export type SubscriptionStatus =
  | 'trialing'
  | 'active'
  | 'past_due'
  | 'canceled'
  | 'incomplete';

export interface PlanLimits {
  postsGenerated: number;
  imagesGenerated: number;
  maxMembers: number;
  metaAccounts: number;
}

export interface PlanDefinition {
  id: PlanId;
  name: string;
  priceLabel: string;
  priceMonthly: number;
  limits: PlanLimits;
  features: string[];
  stripePriceId?: string;
}

const UNLIMITED = 1_000_000;

export const PLAN_DEFINITIONS: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Free',
    priceLabel: '$0',
    priceMonthly: 0,
    limits: {
      postsGenerated: 10,
      imagesGenerated: 3,
      maxMembers: 1,
      metaAccounts: 1,
    },
    features: [
      '10 posts IA / mes',
      '3 imágenes IA / mes',
      '1 usuario',
      '1 cuenta Meta',
      'Claves IA de plataforma',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceLabel: '$29/mes',
    priceMonthly: 29,
    limits: {
      postsGenerated: 100,
      imagesGenerated: 30,
      maxMembers: 3,
      metaAccounts: 2,
    },
    features: [
      '100 posts IA / mes',
      '30 imágenes IA / mes',
      '3 usuarios',
      '2 cuentas Meta',
      'BYOK — tus propias claves IA',
      'Soporte prioritario',
    ],
    stripePriceId: process.env.STRIPE_PRICE_PRO_MONTHLY?.trim(),
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    priceLabel: 'Personalizado',
    priceMonthly: 0,
    limits: {
      postsGenerated: UNLIMITED,
      imagesGenerated: UNLIMITED,
      maxMembers: 50,
      metaAccounts: UNLIMITED,
    },
    features: [
      'Uso ilimitado*',
      '10+ usuarios',
      'Cuentas Meta ilimitadas',
      'SLA y soporte dedicado',
    ],
  },
};

export function getPlanLimits(planId: PlanId): PlanLimits {
  return PLAN_DEFINITIONS[planId]?.limits ?? PLAN_DEFINITIONS.free.limits;
}

export function isUnlimited(value: number): boolean {
  return value >= UNLIMITED;
}

export function currentPeriod(): string {
  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${now.getUTCFullYear()}-${month}`;
}
