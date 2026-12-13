import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/server-auth";
import { redirect } from "next/navigation";
export default async function Layout({children}:{children:React.ReactNode}) {
  const auth = await requireUser(["admin"]);
  if (auth.response) redirect("/login");
  return <AppShell role="admin" userName={auth.profile?.name} userEmail={auth.profile?.email}>{children}</AppShell>;
}
