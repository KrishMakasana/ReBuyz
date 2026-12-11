"use server";
import {revalidatePath} from "next/cache";
import {requireRole} from "@/lib/auth/session";
import {createClient} from "@/lib/supabase/server";
export async function updateCustomerProfile(fd:FormData){
 const {user}=await requireRole(["customer"],"/account");
 const full_name=String(fd.get("full_name")||"").trim();
 const phone=String(fd.get("phone")||"").trim()||null;
 const bio=String(fd.get("bio")||"").trim()||null;
 if(full_name.length<2) throw new Error("Enter your full name.");
 const db:any=await createClient();
 const {error}=await db.from("profiles").update({full_name,phone,bio}).eq("id",user.id);
 if(error) throw new Error(error.message);
 await db.from("user_activity").insert({user_id:user.id,activity_type:"profile_updated",description:"Updated customer profile"});
 revalidatePath("/account");
}

export async function saveCustomerAddress(fd:FormData){
 const {user}=await requireRole(["customer"],"/account");
 const id=String(fd.get("id")||"").trim();
 const label=String(fd.get("label")||"Home").trim().slice(0,40);
 const recipient_name=String(fd.get("recipient_name")||"").trim();
 const phone=String(fd.get("phone")||"").trim();
 const address_line1=String(fd.get("address_line1")||"").trim();
 const address_line2=String(fd.get("address_line2")||"").trim()||null;
 const city=String(fd.get("city")||"").trim();
 const state=String(fd.get("state")||"").trim();
 const postal_code=String(fd.get("postal_code")||"").replace(/\D/g,"").slice(0,6);
 const is_default=fd.get("is_default")==="on";
 if(recipient_name.length<2||address_line1.length<5||city.length<2||state.length<2||!/^[0-9]{6}$/.test(postal_code)||phone.replace(/\D/g,"").length<10) throw new Error("Enter a valid 6-digit Indian PIN code and check the recipient, phone and complete delivery address.");
 const db:any=await createClient();
 if(is_default){const {error:clearError}=await db.from("customer_addresses").update({is_default:false}).eq("user_id",user.id);if(clearError)throw new Error(clearError.message);}
 const values={user_id:user.id,label,recipient_name,phone,address_line1,address_line2,city,state,postal_code,is_default};
 const result=id?await db.from("customer_addresses").update(values).eq("id",id).eq("user_id",user.id):await db.from("customer_addresses").insert(values);
 if(result.error) throw new Error(result.error.message);
 await db.from("user_activity").insert({user_id:user.id,activity_type:"address_saved",description:"Saved a delivery address"});
 revalidatePath("/account");revalidatePath("/cart");
}
export async function deleteCustomerAddress(fd:FormData){
 const {user}=await requireRole(["customer"],"/account");
 const db:any=await createClient();
 const {error}=await db.from("customer_addresses").delete().eq("id",String(fd.get("id")||"")).eq("user_id",user.id);
 if(error)throw new Error(error.message);
 revalidatePath("/account");revalidatePath("/cart");
}
