import { NextResponse } from "next/server";
import { clearLocalSessionCookie } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/utils";

export async function POST(req: Request) {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore signout error
    }
  }
  const res = NextResponse.json({ ok: true });
  clearLocalSessionCookie(res, req);
  return res;
}
