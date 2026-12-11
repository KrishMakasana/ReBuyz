import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  try {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) return jsonError("Online payments are not configured yet. Please use Cash on Delivery.", 503);

    const supabase: any = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return jsonError("Please sign in again.", 401);
    const { data: profile } = await supabase.from("profiles").select("role,account_status").eq("id", user.id).single();
    if (profile?.role !== "customer" || profile.account_status !== "active") return jsonError("Only active customer accounts can place orders.", 403);

    const body = await request.json();
    const shipping = body?.shipping;
    const items = body?.items;
    if (!shipping || !Array.isArray(items) || items.length < 1 || items.length > 30) return jsonError("Invalid checkout details.");

    const { data: created, error: createError } = await supabase.rpc("create_razorpay_pending_order", {
      p_buyer_id: user.id,
      p_shipping: shipping,
      p_items: items,
    });
    if (createError) return jsonError(createError.message);
    const order = Array.isArray(created) ? created[0] : created;
    if (!order?.order_id || !order?.total_amount) return jsonError("Unable to prepare this order. Please try again.", 500);

    const amountPaise = Math.round(Number(order.total_amount) * 100);
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const razorpayResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt: String(order.order_number).slice(0, 40), notes: { rebuyz_order_id: order.order_id } }),
      cache: "no-store",
    });
    const razorpayOrder = await razorpayResponse.json();
    if (!razorpayResponse.ok || !razorpayOrder?.id) {
      const admin = createAdminClient();
      await admin.from("orders").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", order.order_id).eq("buyer_id", user.id);
      return jsonError(razorpayOrder?.error?.description || "Razorpay could not create the payment. Please try again.", 502);
    }

    const admin = createAdminClient();
    const { error: paymentError } = await admin.from("payments").insert({
      order_id: order.order_id,
      provider: "razorpay",
      provider_order_id: razorpayOrder.id,
      amount: Number(order.total_amount),
      currency: "INR",
      status: "created",
      signature_verified: false,
    });
    if (paymentError) {
      await admin.from("orders").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", order.order_id);
      return jsonError("Payment setup failed. Please try again.", 500);
    }

    return NextResponse.json({
      keyId,
      razorpayOrderId: razorpayOrder.id,
      amount: amountPaise,
      currency: "INR",
      orderId: order.order_id,
      orderNumber: order.order_number,
      name: shipping.recipient || user.user_metadata?.full_name || "ReBuyz customer",
      email: user.email || "",
      phone: String(shipping.phone || ""),
    });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unable to start payment.", 500);
  }
}
