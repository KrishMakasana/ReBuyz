import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) return NextResponse.json({ error: "Razorpay is not configured on the server." }, { status: 503 });

    const supabase: any = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

    const body = await request.json();
    const orderId = String(body?.orderId || "");
    if (!orderId) return NextResponse.json({ error: "Missing order reference." }, { status: 400 });

    const admin = createAdminClient();
    const { data: order, error: orderError } = await admin.from("orders")
      .select("id,order_number,buyer_id,status,payment_status,payment_method,total_amount,shipping_name,shipping_phone")
      .eq("id", orderId).eq("buyer_id", user.id).maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (String(order.payment_method || "").toLowerCase() !== "razorpay" || String(order.payment_status || "").toLowerCase() !== "pending" || order.status !== "pending_payment") {
      return NextResponse.json({ error: "This order is not eligible for payment retry. Check its latest payment status before trying again." }, { status: 409 });
    }

    const amountPaise = Math.round(Number(order.total_amount) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise <= 0) return NextResponse.json({ error: "Invalid order amount." }, { status: 400 });
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const providerResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt: String(order.order_number).slice(0, 40), notes: { rebuyz_order_id: order.id, payment_retry: "true" } }),
      cache: "no-store",
    });
    const providerOrder = await providerResponse.json();
    if (!providerResponse.ok || !providerOrder?.id) return NextResponse.json({ error: providerOrder?.error?.description || "Razorpay could not prepare the retry payment." }, { status: 502 });

    const { error: insertError } = await admin.from("payments").insert({
      order_id: order.id, provider: "razorpay", provider_order_id: providerOrder.id,
      amount: Number(order.total_amount), currency: "INR", status: "created", signature_verified: false,
    });
    if (insertError) return NextResponse.json({ error: "Could not save the new payment attempt. Please contact support before retrying." }, { status: 500 });

    return NextResponse.json({
      keyId, razorpayOrderId: providerOrder.id, amount: amountPaise, currency: "INR",
      orderId: order.id, orderNumber: order.order_number,
      name: order.shipping_name || user.user_metadata?.full_name || "ReBuyz customer",
      email: user.email || "", phone: order.shipping_phone || "",
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to retry payment." }, { status: 500 });
  }
}
