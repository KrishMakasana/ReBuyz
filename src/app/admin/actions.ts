"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function reviewListingAction(fd: FormData) {
  await requireRole(["admin"], "/admin");
  const id=String(fd.get("id")||""), status=String(fd.get("status")||""), note=String(fd.get("note")||"");
  if(!id || !["approved","rejected"].includes(status)) throw new Error("Invalid listing review");
  const db:any=await createClient();
  const {error}=await db.rpc("admin_review_listing",{p_listing_id:id,p_status:status,p_note:note});
  if(error) throw new Error(error.message);
  revalidatePath("/admin"); revalidatePath("/"); revalidatePath("/search");
}
export async function reviewSellerAction(fd: FormData) {
  await requireRole(["admin"], "/admin");
  const id=String(fd.get("id")||""), status=String(fd.get("status")||""), note=String(fd.get("note")||"");
  if(!id || !["approved","rejected"].includes(status)) throw new Error("Invalid seller review");
  const db:any=await createClient();
  const {error}=await db.rpc("admin_review_seller",{p_request_id:id,p_status:status,p_note:note});
  if(error) throw new Error(error.message);
  revalidatePath("/admin"); revalidatePath("/account"); revalidatePath("/seller/dashboard");
}
export async function setUserStatusAction(fd: FormData) {
  await requireRole(["admin"], "/admin");
  const id=String(fd.get("id")||""), status=String(fd.get("status")||""), reason=String(fd.get("reason")||"");
  const db:any=await createClient();
  const {error}=await db.rpc("admin_set_user_status",{p_user_id:id,p_status:status,p_reason:reason});
  if(error) throw new Error(error.message);
  revalidatePath("/admin");
}

