import Stripe from 'stripe';

export class StripeClient {
  private stripe: Stripe;

  constructor(apiKey?: string) {
    this.stripe = new Stripe(apiKey || process.env.STRIPE_API_KEY || 'dummy-key', {
      apiVersion: '2023-10-16' as any,
    });
  }

  async createCharge(amount: number, currency: string, customerId: string) {
    return this.stripe.paymentIntents.create({
      amount,
      currency,
      customer: customerId,
    });
  }

  async constructWebhookEvent(payload: string | Buffer, signature: string, secret: string) {
    return this.stripe.webhooks.constructEvent(payload, signature, secret);
  }
}
