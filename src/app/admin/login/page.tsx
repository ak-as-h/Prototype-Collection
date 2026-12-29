import { redirect } from "next/navigation";
import { getCurrentAdmin, isLocalAdminConfigured } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/utils";
import { AdminLoginForm } from "@/components/admin/login-form";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const admin = await getCurrentAdmin();
  if (admin) redirect("/admin");

  return (
    <AdminLoginForm
      authMode={isSupabaseConfigured() ? "supabase" : "local"}
      configured={isSupabaseConfigured() || isLocalAdminConfigured()}
    />
  );
}
