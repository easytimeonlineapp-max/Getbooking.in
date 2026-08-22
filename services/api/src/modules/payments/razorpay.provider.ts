import { createHmac, timingSafeEqual } from "node:crypto";
import { Injectable } from "@nestjs/common";
import {
  PaymentProvider,
  ProviderOrder,
  ProviderRefund,
  VerifiedWebhookEvent,
} from "./payment-provider";

@Injectable()
export class RazorpayPaymentProvider implements PaymentProvider {
  readonly name = "razorpay";

  async createOrder(
    _input: { bookingId: string; amountPaise: bigint; currency: "INR" },
    _idempotencyKey: string,
  ): Promise<ProviderOrder> {
    throw new Error("RAZORPAY_HTTP_ADAPTER_NOT_CONFIGURED");
  }

  async verifyWebhook(
    rawBody: Buffer,
    headers: Readonly<Record<string, string | string[] | undefined>>,
  ): Promise<VerifiedWebhookEvent> {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const header = headers["x-razorpay-signature"];
    const signature = Array.isArray(header) ? header[0] : header;
    if (!secret || !signature) throw new Error("INVALID_WEBHOOK_SIGNATURE");
    const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
    const receivedBuffer = Buffer.from(signature, "utf8");
    const expectedBuffer = Buffer.from(expected, "utf8");
    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(receivedBuffer, expectedBuffer)
    )
      throw new Error("INVALID_WEBHOOK_SIGNATURE");
    const payload: unknown = JSON.parse(rawBody.toString("utf8"));
    if (!isRazorpayEnvelope(payload))
      throw new Error("INVALID_WEBHOOK_PAYLOAD");
    const payment = payload.payload.payment?.entity;
    return {
      eventId: payload.id,
      eventType: payload.event,
      providerOrderId: payment?.order_id ?? "",
      ...(payment?.id ? { providerPaymentId: payment.id } : {}),
      ...(payment?.amount !== undefined
        ? { amountPaise: BigInt(payment.amount) }
        : {}),
      payload,
    };
  }

  async fetchPayment(
    _providerPaymentId: string,
  ): Promise<{ amountPaise: bigint; status: string }> {
    throw new Error("RAZORPAY_HTTP_ADAPTER_NOT_CONFIGURED");
  }

  async createRefund(
    _input: { providerPaymentId: string; amountPaise: bigint },
    _idempotencyKey: string,
  ): Promise<ProviderRefund> {
    throw new Error("RAZORPAY_HTTP_ADAPTER_NOT_CONFIGURED");
  }

  async fetchRefund(_providerRefundId: string): Promise<ProviderRefund> {
    throw new Error("RAZORPAY_HTTP_ADAPTER_NOT_CONFIGURED");
  }
}

interface RazorpayEnvelope {
  id: string;
  event: string;
  payload: {
    payment?: { entity?: { id?: string; order_id?: string; amount?: number } };
  };
}

function isRazorpayEnvelope(value: unknown): value is RazorpayEnvelope {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.event === "string" &&
    typeof candidate.payload === "object"
  );
}

