import { PrismaClient, Payment } from '@prisma/client';
import { StripeClient } from './stripe';
import { UserService } from '../users/user.service';

export interface CreatePaymentDto {
  userId: string;
  amount: number;
  currency?: string;
}

export class PaymentService {
  private prisma: PrismaClient;

  constructor(
    private stripeClient: StripeClient = new StripeClient(),
    private userService: UserService = new UserService(),
    prismaClient?: PrismaClient
  ) {
    this.prisma = prismaClient || new PrismaClient();
  }

  async processPayment(dto: CreatePaymentDto): Promise<Payment> {
    const user = await this.userService.getUserById(dto.userId);

    const charge = await this.stripeClient.createCharge(
      dto.amount,
      dto.currency || 'usd',
      user.id
    );

    const payment = await this.prisma.payment.create({
      data: {
        userId: user.id,
        amount: dto.amount,
        currency: dto.currency || 'usd',
        stripeInvoiceId: charge.id,
        status: 'succeeded',
      },
    });

    await this.userService.upgradeUserTier(user.id, 'pro');

    return payment;
  }

  async handleWebhookEvent(event: any): Promise<void> {
    if (event.type === 'invoice.payment_succeeded') {
      const invoice = event.data.object;
      const stripeInvoiceId = invoice.id;
      
      const payment = await this.prisma.payment.findUnique({
        where: { stripeInvoiceId },
      });

      if (payment) {
        await this.prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'confirmed' },
        });
        await this.userService.upgradeUserTier(payment.userId, 'pro');
      }
    }
  }

  async getPaymentsByUser(userId: string): Promise<Payment[]> {
    return this.prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
