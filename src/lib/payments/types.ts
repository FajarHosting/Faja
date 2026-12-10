export type PaymentMethodCode = "QRIS" | "BANK_TRANSFER" | "EWALLET" | "GATEWAY";
export type PaymentIntentInput = { orderId: string; orderNumber: string; amount: number; customerEmail: string };
export type PaymentIntent = { provider: string; reference: string; redirectUrl?: string; expiresAt: Date; instructions?: string };
export interface PaymentProvider {
  readonly code: PaymentMethodCode;
  createIntent(input: PaymentIntentInput): Promise<PaymentIntent>;
  verifyWebhook?(rawBody: string, signature: string): Promise<{ reference: string; paid: boolean }>;
}
export class ManualPaymentProvider implements PaymentProvider {
  constructor(readonly code: "QRIS" | "BANK_TRANSFER") {}
  async createIntent(input: PaymentIntentInput): Promise<PaymentIntent> {
    return { provider: "manual", reference: input.orderNumber, expiresAt: new Date(Date.now() + 60 * 60 * 1000), instructions: "Customer melakukan pembayaran manual dan menunggu pemeriksaan admin." };
  }
}
