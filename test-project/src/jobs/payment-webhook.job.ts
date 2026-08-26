import { StripeClient } from '../payments/stripe';
import { PaymentService } from '../payments/payment.service';

export class PaymentWebhookJob {
  constructor(
    private stripeClient: StripeClient = new StripeClient(),
    private paymentService: PaymentService = new PaymentService()
  ) {}

  /**
   * Processes raw webhook event incoming from Stripe endpoint
   */
  async execute(payload: string, signature: string, secret: string) {
    const event = await this.stripeClient.constructWebhookEvent(payload, signature, secret);
    await this.paymentService.handleWebhookEvent(event);
    return { processed: true, eventId: event.id };
  }
}
