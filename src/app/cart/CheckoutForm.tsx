"use client";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { GooglePlacesAddress } from "@/components/checkout/GooglePlacesAddress";

type Item = { productId: string; quantity: number };
type Address = { recipient_name: string; phone: string; address_line1: string; address_line2?: string | null; city: string; state: string; postal_code: string };
type PlaceSelection = { address: string; city: string; state: string; postalCode: string; latitude?: number; longitude?: number };
declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, callback: (response: any) => void) => void }; } }

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-rebuyz-razorpay="true"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.dataset.rebuyzRazorpay = "true";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutForm({ items, initialAddress, onlinePaymentEnabled = false }: { items: Item[]; initialAddress?: Address; onlinePaymentEnabled?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash on Delivery");
  const [address, setAddress] = useState([initialAddress?.address_line1, initialAddress?.address_line2].filter(Boolean).join(", "));
  const [city, setCity] = useState(initialAddress?.city || "");
  const [state, setState] = useState(initialAddress?.state || "");
  const [postalCode, setPostalCode] = useState(initialAddress?.postal_code || "");
  const [latitude, setLatitude] = useState<number | undefined>();
  const [longitude, setLongitude] = useState<number | undefined>();
  const onPlaceSelected = useCallback((place: PlaceSelection) => {
    if (place.address) setAddress(place.address);
    if (place.city) setCity(place.city);
    if (place.state) setState(place.state);
    if (place.postalCode) setPostalCode(place.postalCode);
    setLatitude(place.latitude);
    setLongitude(place.longitude);
  }, []);

  async function submit(fd: FormData) {
    setBusy(true); setError("");
    try {
      const db: any = createClient();
      const { data: { user }, error: authError } = await db.auth.getUser();
      if (authError || !user) throw new Error("Please sign in again.");
      const { data: profile } = await db.from("profiles").select("role,account_status").eq("id", user.id).single();
      if (profile?.role !== "customer" || profile.account_status !== "active") throw new Error("Only active customer accounts can place orders.");
      const shipping = {
        recipient: String(fd.get("recipient") || "").trim(),
        phone: String(fd.get("phone") || "").trim(),
        address: address.trim(), city: city.trim(), state: state.trim(), postalCode: postalCode.trim(),
        notes: String(fd.get("notes") || "").trim(), latitude, longitude,
      };
      if (!shipping.recipient || !shipping.phone || shipping.address.length < 5 || !shipping.city || !shipping.state || !/^[0-9]{6}$/.test(shipping.postalCode)) {
        throw new Error("Enter a recipient, phone number, full address, city, state and valid 6-digit PIN code.");
      }

      if (paymentMethod === "Cash on Delivery") {
        const { data, error: orderError } = await db.rpc("create_delivery_payment_order", {
          p_buyer_id: user.id, p_payment_method: "Cash on Delivery", p_shipping: shipping, p_items: items,
        });
        if (orderError) throw new Error(orderError.message);
        router.push(`/orders?placed=${encodeURIComponent(data?.[0]?.order_number || "success")}`);
        router.refresh();
        return;
      }

      const response = await fetch("/api/payments/razorpay/create-order", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shipping, items }),
      });
      const created = await response.json();
      if (!response.ok) throw new Error(created.error || "Unable to start online payment.");
      const loaded = await loadRazorpay();
      if (!loaded || !window.Razorpay) throw new Error("Razorpay Checkout could not load. Please try again or choose Cash on Delivery.");

      const checkout = new window.Razorpay({
        key: created.keyId,
        amount: created.amount,
        currency: created.currency,
        name: "ReBuyz",
        description: `Order ${created.orderNumber}`,
        order_id: created.razorpayOrderId,
        prefill: { name: created.name, email: created.email, contact: created.phone },
        notes: { rebuyz_order_id: created.orderId },
        theme: { color: "#059669" },
        handler: async (paymentResponse: any) => {
          try {
            const verifiedResponse = await fetch("/api/payments/razorpay/verify", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ ...paymentResponse, order_id: created.orderId }),
            });
            const verified = await verifiedResponse.json();
            if (!verifiedResponse.ok) throw new Error(verified.error || "Payment verification failed.");
            router.push(`/orders?placed=${encodeURIComponent(verified.orderNumber || created.orderNumber)}`);
            router.refresh();
          } catch (verifyError) {
            setError(verifyError instanceof Error ? verifyError.message : "Payment was received but confirmation is pending. Please check My orders before retrying.");
            setBusy(false);
          }
        },
        modal: { ondismiss: () => {
          void fetch("/api/payments/razorpay/cancel", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: created.orderId }),
          });
          setBusy(false);
        } },
      });
      checkout.on("payment.failed", (failure: any) => {
        setError(failure?.error?.description || "Payment failed. You can retry or choose Cash on Delivery.");
        setBusy(false);
      });
      checkout.open();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed. Please try again.");
      setBusy(false);
    }
  }

  return <form action={submit} className="space-y-4">
    <div className="grid gap-4 sm:grid-cols-2">
      <Field name="recipient" label="Recipient name" required defaultValue={initialAddress?.recipient_name}/>
      <Field name="phone" label="Mobile number" required defaultValue={initialAddress?.phone} inputMode="tel"/>
      <div className="space-y-2 sm:col-span-2"><span className="block text-sm font-medium text-slate-700">Find your delivery address</span><GooglePlacesAddress onSelect={onPlaceSelected}/></div>
      <Field name="address" label="Address" required value={address} onChange={setAddress}/>
      <Field name="city" label="City" required value={city} onChange={setCity}/>
      <Field name="state" label="State" required value={state} onChange={setState}/>
      <Field name="postalCode" label="PIN code" required value={postalCode} onChange={setPostalCode} inputMode="numeric" maxLength={6} pattern="[0-9]{6}"/>
    </div>
    <label className="block text-sm font-medium text-slate-700">Delivery instructions (optional)<textarea name="notes" rows={2} className="mt-1 w-full rounded-xl border border-slate-300 p-3"/></label>
    <fieldset><legend className="text-sm font-semibold text-slate-800">Payment method</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">
      <label className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${paymentMethod === "Cash on Delivery" ? "border-emerald-200 bg-emerald-50/50" : "border-slate-200 bg-white"}`}><input type="radio" name="paymentMethod" value="Cash on Delivery" checked={paymentMethod === "Cash on Delivery"} onChange={() => setPaymentMethod("Cash on Delivery")}/> <span><b className="block">Cash on delivery</b><small className="text-xs text-slate-500">Pay when your order arrives</small></span></label>
      <label className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${onlinePaymentEnabled ? "cursor-pointer" : "cursor-not-allowed opacity-60"}`}><input type="radio" name="paymentMethod" value="Online Payment" checked={paymentMethod === "Online Payment"} disabled={!onlinePaymentEnabled} onChange={() => setPaymentMethod("Online Payment")}/> <span><b className="block">Pay online with Razorpay</b><small className="text-xs text-slate-500">UPI, cards, netbanking and wallets</small></span></label>
    </div>{!onlinePaymentEnabled && <p className="mt-2 text-xs text-slate-500">Online payment becomes available after Razorpay keys are configured.</p>}</fieldset>
    {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <button disabled={busy} className="w-full rounded-xl bg-emerald-600 px-5 py-3.5 font-semibold text-white disabled:opacity-50">{busy ? (paymentMethod === "Online Payment" ? "Preparing secure payment…" : "Placing order…") : paymentMethod === "Online Payment" ? "Continue to secure payment" : "Place order"}</button>
  </form>;
}

function Field({ name, label, required, defaultValue, value, onChange, inputMode, maxLength, pattern }: { name: string; label: string; required?: boolean; defaultValue?: string; value?: string; onChange?: (value: string) => void; inputMode?: "numeric" | "tel"; maxLength?: number; pattern?: string }) {
  return <label className="text-sm font-medium text-slate-700">{label}<input name={name} required={required} defaultValue={onChange ? undefined : defaultValue || ""} value={onChange ? value : undefined} onChange={onChange ? (event) => onChange(event.target.value) : undefined} inputMode={inputMode} maxLength={maxLength} pattern={pattern} className="mt-1 w-full rounded-xl border border-slate-300 p-3"/></label>;
}
