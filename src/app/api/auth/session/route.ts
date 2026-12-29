import { NextResponse } from "next/server";
import { getCurrentAdmin, isLocalAdminConfigured } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getCurrentAdmin();
  return NextResponse.json({
    authenticated: Boolean(admin),
    user: admin,
    authMode: "local",
    configured: isLocalAdminConfigured(),
  });
}
