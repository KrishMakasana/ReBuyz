import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabase: any = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    const { orderId } = await request.json();
    if (!orderId || typeof orderId !== "string") return NextResponse.json({ error: "Invalid order." }, { status: 400 });
    const admin = createAdminClient();
    const { data: order } = await admin.from("orders").select("id,status").eq("id", orderId).eq("buyer_id", user.id).maybeSingle();
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (order.status === "pending_payment") {
      await admin.from("orders").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("id", orderId);
      await admin.from("payments").update({ status: "failed", failure_reason: "Checkout closed before payment confirmation", updated_at: new Date().toISOString() }).eq("order_id", orderId).eq("status", "created");
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to close pending checkout." }, { status: 500 });
  }
}
