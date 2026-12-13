import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/server-auth";
import { redirect } from "next/navigation";
export default async function Layout({children}:{children:React.ReactNode}) {
  const auth=await requireUser(["retailer"]);
  if(auth.response) redirect("/login");
  const {data:business}=await auth.supabase.from("retailers").select("status").eq("user_id",auth.user!.id).maybeSingle();
  if(!business || business.status!=="active") redirect("/account-pending");
  return <AppShell role="retailer" userName={auth.profile?.name} userEmail={auth.profile?.email}>{children}</AppShell>;
}
