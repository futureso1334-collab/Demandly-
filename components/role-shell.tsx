import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/server-auth";

// Wraps shared pages (/profile, /settings, /support) in the same shell as the
// role workspaces, so header, menu and navigation are always available.
export async function RoleShell({ children }: { children: React.ReactNode }) {
  const auth = await requireUser(["retailer", "brand", "admin"]);
  if (auth.response || !auth.profile) redirect("/login");
  return (
    <AppShell role={auth.profile.role as "retailer" | "brand" | "admin"} userName={auth.profile.name} userEmail={auth.profile.email}>
      {children}
    </AppShell>
  );
}
