import type Stripe from 'stripe';
import { organizationRepository } from '../db/repositories/organization.repository';
import { usageService } from './usage.service';
import { PLAN_DEFINITIONS, type PlanId } from '../lib/plans';
import type { CheckoutResponse, PortalResponse, UsageSummary } from '../models/billing.model';
import { getStripe, getFrontendUrl, isStripeConfigured } from '../lib/stripe';

export class BillingService {
  listPlans() {
    return Object.values(PLAN_DEFINITIONS).map((plan) => ({
      id: plan.id,
      name: plan.name,
      priceLabel: plan.priceLabel,
      priceMonthly: plan.priceMonthly,
      limits: plan.limits,
      features: plan.features,
      available: plan.id === 'free' || (plan.id === 'pro' && Boolean(plan.stripePriceId)),
    }));
  }

  async getUsage(organizationId: string): Promise<UsageSummary> {
    return usageService.getSummary(organizationId);
  }

  async createCheckout(organizationId: string, userEmail: string): Promise<CheckoutResponse> {
    if (!isStripeConfigured()) {
      throw new Error('Stripe no está configurado en el servidor');
    }

    const priceId = PLAN_DEFINITIONS.pro.stripePriceId;
    if (!priceId) {
      throw new Error('STRIPE_PRICE_PRO_MONTHLY no está configurado');
    }

    const org = await organizationRepository.findBillingById(organizationId);
    if (!org) throw new Error('Organización no encontrada');
    if (org.plan === 'pro' && org.subscriptionStatus === 'active') {
      throw new Error('Ya tienes el plan Pro activo');
    }

    const stripe = getStripe();
    let customerId = org.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: userEmail,
        name: org.name,
        metadata: { organizationId: org.id },
      });
      customerId = customer.id;
      await organizationRepository.updateStripeCustomer(org.id, customerId);
    }

    const frontend = getFrontendUrl();
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${frontend}/app/facturacion?checkout=success`,
      cancel_url: `${frontend}/app/facturacion?checkout=canceled`,
      metadata: { organizationId: org.id },
      subscription_data: {
        metadata: { organizationId: org.id },
      },
    });

    if (!session.url) {
      throw new Error('Stripe no devolvió URL de checkout');
    }

    return { url: session.url };
  }

  async createPortal(organizationId: string): Promise<PortalResponse> {
    if (!isStripeConfigured()) {
      throw new Error('Stripe no está configurado en el servidor');
    }

    const org = await organizationRepository.findBillingById(organizationId);
    if (!org?.stripeCustomerId) {
      throw new Error('No hay suscripción de Stripe asociada a esta organización');
    }

    const stripe = getStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: org.stripeCustomerId,
      return_url: `${getFrontendUrl()}/app/facturacion`,
    });

    return { url: session.url };
  }

  async handleWebhookEvent(event: Stripe.Event): Promise<void> {
    switch (event.type) {
      case 'checkout.session.completed':
        await this.onCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      case 'customer.subscription.updated':
        await this.onSubscriptionUpdated(event.data.object as Stripe.Subscription);
        break;
      case 'customer.subscription.deleted':
        await this.onSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;
      default:
        break;
    }
  }

  private async onCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
    const organizationId = session.metadata?.organizationId;
    if (!organizationId) return;

    const subscriptionId = typeof session.subscription === 'string'
      ? session.subscription
      : session.subscription?.id;

    await organizationRepository.updateSubscription(organizationId, {
      plan: 'pro',
      stripeSubscriptionId: subscriptionId ?? undefined,
      subscriptionStatus: 'active',
    });
  }

  private async onSubscriptionUpdated(subscription: Stripe.Subscription): Promise<void> {
    const organizationId = subscription.metadata?.organizationId
      ?? await this.findOrgByCustomerId(subscription.customer as string);

    if (!organizationId) return;

    const isActive = subscription.status === 'active' || subscription.status === 'trialing';
    await organizationRepository.updateSubscription(organizationId, {
      plan: isActive ? 'pro' : 'free',
      stripeSubscriptionId: subscription.id,
      subscriptionStatus: mapStripeStatus(subscription.status),
    });
  }

  private async onSubscriptionDeleted(subscription: Stripe.Subscription): Promise<void> {
    const organizationId = subscription.metadata?.organizationId
      ?? await this.findOrgByCustomerId(subscription.customer as string);

    if (!organizationId) return;

    await organizationRepository.updateSubscription(organizationId, {
      plan: 'free',
      stripeSubscriptionId: undefined,
      subscriptionStatus: 'canceled',
    });
  }

  private async findOrgByCustomerId(customerId: string): Promise<string | null> {
    if (!customerId) return null;
    const org = await organizationRepository.findByStripeCustomerId(customerId);
    return org?.id ?? null;
  }
}

function mapStripeStatus(status: Stripe.Subscription.Status): 'active' | 'trialing' | 'past_due' | 'canceled' | 'incomplete' {
  switch (status) {
    case 'trialing':
      return 'trialing';
    case 'past_due':
    case 'unpaid':
      return 'past_due';
    case 'canceled':
      return 'canceled';
    case 'incomplete':
    case 'incomplete_expired':
      return 'incomplete';
    default:
      return 'active';
  }
}

export const billingService = new BillingService();
