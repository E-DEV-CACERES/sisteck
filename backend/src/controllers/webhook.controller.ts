import type { Request, Response } from 'express';
import { billingService } from '../services/billing.service';
import { getStripe } from '../lib/stripe';

export async function handleStripeWebhook(req: Request, res: Response): Promise<void> {
  const signature = req.headers['stripe-signature'];
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!signature || !secret) {
    res.status(400).json({ error: 'Webhook no configurado' });
    return;
  }

  try {
    const stripe = getStripe();
    const event = stripe.webhooks.constructEvent(
      req.body as Buffer,
      signature,
      secret,
    );
    await billingService.handleWebhookEvent(event);
    res.json({ received: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Webhook inválido';
    console.error('Stripe webhook error:', message);
    res.status(400).json({ error: message });
  }
}
