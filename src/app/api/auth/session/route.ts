import { NextResponse } from "next/server";
import { getCurrentAdmin, isLocalAdminConfigured } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getCurrentAdmin();
  return NextResponse.json({
    authenticated: Boolean(admin),
    user: admin,
    authMode: isSupabaseConfigured() ? "supabase" : "local",
    configured: isSupabaseConfigured() || isLocalAdminConfigured(),
  });
}
