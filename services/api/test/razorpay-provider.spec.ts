import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { RazorpayPaymentProvider } from "../src/modules/payments/razorpay.provider";

describe("RazorpayPaymentProvider", () => {
  it("authenticates and normalizes a captured-payment webhook", async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "test-secret";
    const rawBody = Buffer.from(
      JSON.stringify({
        id: "evt_1",
        event: "payment.captured",
        payload: {
          payment: {
            entity: { id: "pay_1", order_id: "order_1", amount: 12_345 },
          },
        },
      }),
    );
    const signature = createHmac("sha256", "test-secret")
      .update(rawBody)
      .digest("hex");
    const event = await new RazorpayPaymentProvider().verifyWebhook(rawBody, {
      "x-razorpay-signature": signature,
    });
    expect(event.eventId).toBe("evt_1");
    expect(event.amountPaise).toBe(12_345n);
  });

  it("rejects an invalid signature before parsing provider state", async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "test-secret";
    await expect(
      new RazorpayPaymentProvider().verifyWebhook(Buffer.from("{}"), {
        "x-razorpay-signature": "bad",
      }),
    ).rejects.toThrow("INVALID_WEBHOOK_SIGNATURE");
  });
});

