import {requireRole} from "@/lib/auth/session";
import {createClient} from "@/lib/supabase/server";
export async function GET(){
 await requireRole(["admin"],"/admin");
 const db:any=await createClient();
 const [{data:orders},{data:payments},{data:profiles},{data:listings}]=await Promise.all([
  db.from("orders").select("order_number,status,total_amount,payment_status,created_at"),
  db.from("payments").select("amount,status,provider_payment_id,created_at"),
  db.from("profiles").select("email,full_name,role,account_status,created_at"),
  db.from("listings").select("title,status,price,stock,created_at")
 ]);
 const lines=[["REPORT","SecondHand Marketplace"],["Generated at",new Date().toISOString()],[],["ORDERS","Order number","Status","Total INR","Payment status","Created at"],...(orders||[]).map((x:any)=>["",x.order_number,x.status,x.total_amount,x.payment_status,x.created_at]),[],["PAYMENTS","Amount INR","Status","Provider payment ID","Created at"],...(payments||[]).map((x:any)=>["",x.amount,x.status,x.provider_payment_id,x.created_at]),[],["MEMBERS","Email","Name","Role","Account status","Joined"],...(profiles||[]).map((x:any)=>["",x.email,x.full_name,x.role,x.account_status,x.created_at]),[],["LISTINGS","Title","Status","Price INR","Stock","Created at"],...(listings||[]).map((x:any)=>["",x.title,x.status,x.price,x.stock,x.created_at])];
 const csv=lines.map((row:any[])=>row.map(v=>{let s=String(v??"");if(/^[=+@-]/.test(s))s="'"+s;return `"${s.replaceAll('"','""')}"`}).join(",")).join("\r\n");
 return new Response(csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=rebuyz-marketplace-report.csv","Cache-Control":"no-store"}});
}
