import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";
  const expected = createHmac("sha256", webhookSecret).update(rawBody).digest();
  let supplied = Buffer.alloc(0);
  try { supplied = Buffer.from(signature, "hex"); } catch { /* invalid signature */ }
  if (supplied.length !== expected.length || !timingSafeEqual(expected, supplied)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  try {
    const event = JSON.parse(rawBody);
    if (event.event !== "payment.captured") return NextResponse.json({ received: true });
    const paymentEntity = event.payload?.payment?.entity;
    if (!paymentEntity?.order_id || !paymentEntity?.id) return NextResponse.json({ error: "Invalid payment event." }, { status: 400 });
    const admin = createAdminClient();
    const { data: payment, error } = await admin.from("payments").select("order_id,amount,status").eq("provider_order_id", paymentEntity.order_id).single();
    if (error || !payment) return NextResponse.json({ error: "Payment order not found." }, { status: 404 });
    if (paymentEntity.currency !== "INR" || Number(paymentEntity.amount) !== Math.round(Number(payment.amount) * 100)) {
      return NextResponse.json({ error: "Payment amount mismatch." }, { status: 400 });
    }
    const { error: confirmError } = await admin.rpc("confirm_razorpay_payment", {
      p_order_id: payment.order_id,
      p_provider_order_id: paymentEntity.order_id,
      p_provider_payment_id: paymentEntity.id,
    });
    if (confirmError) return NextResponse.json({ error: confirmError.message }, { status: 409 });
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Unable to process webhook." }, { status: 500 });
  }
}
