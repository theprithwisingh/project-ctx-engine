import { PaymentService, CreatePaymentDto } from './payment.service';

export class PaymentController {
  constructor(private paymentService: PaymentService = new PaymentService()) {}

  /**
   * POST /api/payments/checkout
   */
  async checkout(req: { body: CreatePaymentDto }, res: { status: (code: number) => any; json: (data: any) => void }) {
    try {
      const payment = await this.paymentService.processPayment(req.body);
      return res.status(200).json({ success: true, payment });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }

  /**
   * GET /api/payments/history/:userId
   */
  async getHistory(req: { params: { userId: string } }, res: { status: (code: number) => any; json: (data: any) => void }) {
    try {
      const history = await this.paymentService.getPaymentsByUser(req.params.userId);
      return res.status(200).json({ history });
    } catch (err: any) {
      return res.status(400).json({ error: err.message });
    }
  }
}
