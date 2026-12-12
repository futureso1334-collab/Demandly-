export const dynamic = "force-dynamic";
import Support from "@/app/retailer/support/page";
import {redirect} from "next/navigation";
import {getServerSupabase} from "@/lib/server-auth";
export default async function SupportPage(){const s=await getServerSupabase();const {data:{user}}=await s.auth.getUser();if(!user)redirect("/login");return <Support/>}
