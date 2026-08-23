import { Suspense } from "react";
import { CheckoutFlow } from "../../components/checkout-flow";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={<main className="checkout-loading">Loading checkout…</main>}
    >
      <CheckoutFlow />
    </Suspense>
  );
}

