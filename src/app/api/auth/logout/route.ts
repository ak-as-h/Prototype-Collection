import { NextResponse } from "next/server";
import { clearLocalSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const res = NextResponse.json({ ok: true });
  clearLocalSessionCookie(res, req);
  return res;
}
