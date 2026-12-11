import Link from "next/link";
import {Suspense} from "react";
import {Heart,Plus,Store,UserRound,ShoppingCart,ShieldCheck,LogOut} from "lucide-react";
import {SearchBar} from "@/components/search/SearchBar";
import {CategoryNav} from "./CategoryNav";
import {MobileMenu} from "./MobileMenu";
import {Logo} from "./Logo";
import {getSession} from "@/lib/auth/session";
import {signOutAction} from "@/app/(auth)/actions";

export async function Header(){
 const session=await getSession();
 const role=session?.profile.role??"guest";
 const signedIn=Boolean(session);
 const applicant=role==="customer"&&session?.profile.verification_status==="pending";
 return <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
  <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-6 sm:px-6 lg:px-8">
   <MobileMenu role={applicant?"applicant":role}/>
   <Logo/>
   <div className="hidden flex-1 md:block"><Suspense fallback={<div className="h-10 rounded-xl border border-slate-300"/>}><SearchBar/></Suspense></div>
   <nav aria-label="Account" className="ml-auto flex items-center gap-1 sm:gap-2">
    {role==="admin"?<><Link href="/admin" className="flex items-center gap-1.5 rounded-lg bg-slate-950 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800"><ShieldCheck className="h-4 w-4"/> Admin panel</Link><form action={signOutAction}><button className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"><LogOut className="h-4 w-4"/><span className="hidden sm:inline">Sign out</span></button></form></>
    :role==="seller"?<><Link href="/seller/dashboard" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">Seller dashboard</Link>{session?.profile.seller_verified&&<Link href="/sell" className="flex items-center gap-1 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4"/> Add listing</Link>}<form action={signOutAction}><button className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">Sign out</button></form></>
    :applicant?<><Link href="/seller/apply" className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50">Seller application</Link><form action={signOutAction}><button className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">Sign out</button></form></> :<>{role==="customer"&&<><Link href="/cart" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:flex"><ShoppingCart className="h-4 w-4"/><span className="hidden lg:inline">Cart</span></Link><Link href="/favorites" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:flex"><Heart className="h-4 w-4"/><span className="hidden lg:inline">Favorites</span></Link><Link href="/account" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"><UserRound className="h-4 w-4"/><span className="hidden sm:inline">My account</span></Link><Link href="/seller/register" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 lg:flex"><Store className="h-4 w-4"/> Become a seller</Link></>}{role==="guest"&&<><Link href="/login" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"><UserRound className="h-4 w-4"/><span className="hidden sm:inline">Login</span></Link></>}{signedIn&&<form action={signOutAction}><button className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">Sign out</button></form>}</>}
   </nav>
  </div>
  {role!=="admin"&&<><div className="px-4 pb-3 md:hidden"><Suspense fallback={<div className="h-10 rounded-xl border border-slate-300"/>}><SearchBar/></Suspense></div><CategoryNav/></>}
 </header>
}
