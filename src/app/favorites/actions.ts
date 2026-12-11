"use server";
import {revalidatePath} from "next/cache";
import {requireRole} from "@/lib/auth/session";
import {createClient} from "@/lib/supabase/server";
export async function saveFavoriteAction(fd:FormData){
 const {user}=await requireRole(["customer"],"/favorites");
 const db:any=await createClient();
 const id=String(fd.get("listing_id")||"");
 const {error}=await db.from("wishlists").upsert({user_id:user.id,listing_id:id},{onConflict:"user_id,listing_id"});
 if(error) throw new Error(error.message);
 revalidatePath("/favorites");
}
