"use server";
import {revalidatePath} from "next/cache";
import {requireRole} from "@/lib/auth/session";
import {createClient} from "@/lib/supabase/server";
export async function addToCartAction(fd:FormData){
 const {user}=await requireRole(["customer"],"/cart");
 const id=String(fd.get("listing_id")||"");
 const db:any=await createClient();
 const {data:listing,error:lookupError}=await db.from("listings").select("id,stock,status").eq("id",id).single();
 if(lookupError||!listing||listing.status!=="approved"||listing.stock<1) throw new Error("This product is no longer available.");
 const {error}=await db.from("cart_items").upsert({user_id:user.id,listing_id:id,quantity:1},{onConflict:"user_id,listing_id"});
 if(error) throw new Error(error.message);
 await db.from("user_activity").insert({user_id:user.id,activity_type:"cart_item_added",description:"Added a product to cart",metadata:{listing_id:id}});
 revalidatePath("/cart");
}
export async function removeCartItemAction(fd:FormData){
 const {user}=await requireRole(["customer"],"/cart");
 const db:any=await createClient();
 const {error}=await db.from("cart_items").delete().eq("user_id",user.id).eq("listing_id",String(fd.get("listing_id")||""));
 if(error) throw new Error(error.message);
 revalidatePath("/cart");
}

export async function updateCartQuantityAction(fd:FormData){
 const {user}=await requireRole(["customer"],"/cart");
 const id=String(fd.get("listing_id")||"");
 const quantity=Number(fd.get("quantity"));
 if(!Number.isInteger(quantity)||quantity<1||quantity>10) throw new Error("Choose a quantity from 1 to 10.");
 const db:any=await createClient();
 const {data:listing,error:lookupError}=await db.from("listings").select("id,stock,status").eq("id",id).single();
 if(lookupError||!listing||listing.status!=="approved"||listing.stock<quantity) throw new Error("The requested quantity is no longer available.");
 const {error}=await db.from("cart_items").update({quantity}).eq("user_id",user.id).eq("listing_id",id);
 if(error) throw new Error(error.message);
 revalidatePath("/cart");
}
