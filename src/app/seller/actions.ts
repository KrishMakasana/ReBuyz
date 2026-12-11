"use server";
import {revalidatePath} from "next/cache";
import {requireRole} from "@/lib/auth/session";
import {createClient} from "@/lib/supabase/server";
export async function updateShipmentAction(fd:FormData){
 await requireRole(["seller"],"/seller/dashboard");
 const orderId=String(fd.get("order_id")||"");
 const db:any=await createClient();
 const deliveryMethod=String(fd.get("delivery_method")||"");
 const courierName=String(fd.get("carrier")||"").trim();
 const carrier=deliveryMethod==="self"?"Self delivery":deliveryMethod==="courier"?(courierName||"Courier partner"):"";
 const nextStatus=String(fd.get("status")||"packed");
 if(nextStatus==="packed"&&!carrier) throw new Error("Choose a delivery method before packing this order.");
 const trackingNumber=String(fd.get("tracking_number")||"").trim();
 const trackingUrl=String(fd.get("tracking_url")||"").trim();
 if(trackingUrl&&!/^https?:\/\//i.test(trackingUrl)) throw new Error("Tracking link must start with http:// or https://.");
 const {error}=await db.rpc("seller_update_shipment",{p_order_id:orderId,p_carrier:carrier,p_tracking_number:trackingNumber,p_tracking_url:trackingUrl,p_status:nextStatus});
 if(error) throw new Error(error.message);
 revalidatePath("/seller/dashboard");revalidatePath("/orders");
}

export async function updateSellerStoreAction(fd:FormData){
 const {user}=await requireRole(["seller"],"/seller/dashboard");
 const store_name=String(fd.get("store_name")||"").trim();
 const store_description=String(fd.get("store_description")||"").trim();
 if(store_name.length<2) throw new Error("Enter a store name.");
 const db:any=await createClient();
 const {error}=await db.from("profiles").update({store_name,store_description}).eq("id",user.id);
 if(error) throw new Error(error.message);
 await db.from("user_activity").insert({user_id:user.id,activity_type:"store_profile_updated",description:"Updated seller store profile"});
 revalidatePath("/seller/dashboard");
}

export async function confirmCollectionAction(fd:FormData){
 await requireRole(["seller"],"/seller/dashboard");
 const db:any=await createClient();
 const {error}=await db.rpc("seller_confirm_collection",{p_order_id:String(fd.get("order_id")||"")});
 if(error) throw new Error(error.message);
 revalidatePath("/seller/dashboard");revalidatePath("/admin");revalidatePath("/orders");
}

export async function updateSellerListingAction(fd:FormData){
 const {user}=await requireRole(["seller"],"/seller/dashboard");
 const id=String(fd.get("listing_id")||"");
 const title=String(fd.get("title")||"").trim();
 const brand=String(fd.get("brand")||"").trim();
 const model=String(fd.get("model")||"").trim();
 const description=String(fd.get("description")||"").trim();
 const condition=String(fd.get("condition")||"Good");
 const price=Number(fd.get("price"));
 const originalRaw=String(fd.get("original_price")||"").trim();
 const original_price=originalRaw?Number(originalRaw):null;
 const stock=Number(fd.get("stock"));
 if(title.length<5||description.length<30||!["Like New","Excellent","Good","Fair"].includes(condition)||!Number.isFinite(price)||price<=0||!Number.isInteger(stock)||stock<0) throw new Error("Check the title, description, condition, price and stock.");
 if(original_price!==null&&(!Number.isFinite(original_price)||original_price<=price)) throw new Error("Original price must be higher than the selling price.");
 const db:any=await createClient();
 const {error}=await db.from("listings").update({title,brand,model,description,condition,price,original_price,stock,status:stock===0?"sold":"pending_review",reviewed_by:null,reviewed_at:null}).eq("id",id).eq("seller_id",user.id);
 if(error) throw new Error(error.message);
 await db.from("user_activity").insert({user_id:user.id,activity_type:"listing_updated",description:`Updated listing: ${title}`});
 revalidatePath("/seller/dashboard");revalidatePath("/admin");revalidatePath("/");
}
export async function removeSellerListingAction(fd:FormData){
 const {user}=await requireRole(["seller"],"/seller/dashboard");
 const db:any=await createClient();
 const {error}=await db.from("listings").delete().eq("id",String(fd.get("listing_id")||"")).eq("seller_id",user.id);
 if(error) throw new Error(error.message);
 revalidatePath("/seller/dashboard");revalidatePath("/admin");revalidatePath("/");
}
