export interface ProviderOrder {
  readonly id: string;
  readonly amountPaise: bigint;
  readonly currency: "INR";
}
export interface VerifiedWebhookEvent {
  readonly eventId: string;
  readonly eventType: string;
  readonly providerOrderId: string;
  readonly providerPaymentId?: string;
  readonly amountPaise?: bigint;
  readonly payload: object;
}
export interface ProviderRefund {
  readonly id: string;
  readonly status: "PROCESSING" | "SUCCEEDED" | "FAILED";
}

export interface PaymentProvider {
  readonly name: string;
  createOrder(
    input: { bookingId: string; amountPaise: bigint; currency: "INR" },
    idempotencyKey: string,
  ): Promise<ProviderOrder>;
  verifyWebhook(
    rawBody: Buffer,
    headers: Readonly<Record<string, string | string[] | undefined>>,
  ): Promise<VerifiedWebhookEvent>;
  fetchPayment(
    providerPaymentId: string,
  ): Promise<{ amountPaise: bigint; status: string }>;
  createRefund(
    input: { providerPaymentId: string; amountPaise: bigint },
    idempotencyKey: string,
  ): Promise<ProviderRefund>;
  fetchRefund(providerRefundId: string): Promise<ProviderRefund>;
}

export const PAYMENT_PROVIDER = Symbol("PAYMENT_PROVIDER");

