import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    const keyId = process.env.RAZORPAY_KEY_ID;
    if (!secret || !keyId) return NextResponse.json({ error: "Payment verification is not configured." }, { status: 503 });

    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

    const body = await request.json();
    const razorpayOrderId = String(body?.razorpay_order_id || "");
    const razorpayPaymentId = String(body?.razorpay_payment_id || "");
    const razorpaySignature = String(body?.razorpay_signature || "");
    const orderId = String(body?.order_id || "");
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !orderId) return NextResponse.json({ error: "Missing payment verification details." }, { status: 400 });

    const admin = createAdminClient();
    const { data: payment, error: paymentLookupError } = await admin.from("payments")
      .select("id,order_id,provider_order_id,amount,status,orders!inner(id,buyer_id,order_number,total_amount)")
      .eq("order_id", orderId).eq("provider_order_id", razorpayOrderId).single();
    if (paymentLookupError || !payment || (payment.orders as any)?.buyer_id !== user.id) {
      return NextResponse.json({ error: "This payment does not belong to your account." }, { status: 403 });
    }

    const expected = createHmac("sha256", secret).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest();
    let supplied: Buffer;
    try { supplied = Buffer.from(razorpaySignature, "hex"); } catch { supplied = Buffer.alloc(0); }
    if (supplied.length !== expected.length || !timingSafeEqual(expected, supplied)) {
      return NextResponse.json({ error: "Payment signature verification failed." }, { status: 400 });
    }

    // Confirm the provider-side payment is captured before fulfilling stock or the order.
    const auth = Buffer.from(`${keyId}:${secret}`).toString("base64");
    const providerResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpayPaymentId)}`, {
      headers: { Authorization: `Basic ${auth}` }, cache: "no-store",
    });
    const providerPayment = await providerResponse.json();
    if (!providerResponse.ok || providerPayment.order_id !== razorpayOrderId || providerPayment.status !== "captured" || providerPayment.currency !== "INR" || Number(providerPayment.amount) !== Math.round(Number(payment.amount) * 100)) {
      return NextResponse.json({ error: "Payment is not yet captured. If money was deducted, please wait a moment and check your orders before retrying." }, { status: 409 });
    }

    const { data: confirmed, error: confirmError } = await admin.rpc("confirm_razorpay_payment", {
      p_order_id: orderId,
      p_provider_order_id: razorpayOrderId,
      p_provider_payment_id: razorpayPaymentId,
    });
    if (confirmError) return NextResponse.json({ error: confirmError.message }, { status: 409 });
    return NextResponse.json({ ok: true, orderNumber: confirmed?.[0]?.order_number || (payment.orders as any)?.order_number });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to verify payment." }, { status: 500 });
  }
}
