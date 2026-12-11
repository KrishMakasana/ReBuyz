"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, callback: (response: any) => void) => void }; } }

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function RetryRazorpayPayment({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function retry() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/payments/razorpay/retry-order", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }),
      });
      const created = await response.json();
      if (!response.ok) throw new Error(created.error || "Unable to retry payment.");
      if (!(await loadRazorpay()) || !window.Razorpay) throw new Error("Razorpay Checkout could not load. Please try again.");
      const checkout = new window.Razorpay({
        key: created.keyId, amount: created.amount, currency: created.currency,
        name: "ReBuyz", description: `Payment for order ${created.orderNumber}`,
        order_id: created.razorpayOrderId,
        prefill: { name: created.name, email: created.email, contact: created.phone },
        notes: { rebuyz_order_id: created.orderId }, theme: { color: "#059669" },
        handler: async (paymentResponse: any) => {
          try {
            const verifyResponse = await fetch("/api/payments/razorpay/verify", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...paymentResponse, order_id: created.orderId }),
            });
            const verified = await verifyResponse.json();
            if (!verifyResponse.ok) throw new Error(verified.error || "Payment verification is pending.");
            router.push(`/orders/${orderId}/receipt`); router.refresh();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Payment verification is pending. Check your order before trying again.");
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      checkout.on("payment.failed", (failure: any) => {
        setError(failure?.error?.description || "Payment failed. You can try again."); setBusy(false);
      });
      checkout.open();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to retry payment."); setBusy(false);
    }
  }

  return <div className="mt-5 print:hidden">
    <button type="button" onClick={retry} disabled={busy} className="rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
      {busy ? "Preparing secure payment…" : "Pay now with Razorpay"}
    </button>
    {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
  </div>;
}
