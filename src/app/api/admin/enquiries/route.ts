import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { listEnquiries } from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const enquiries = await listEnquiries();
    return NextResponse.json({ enquiries });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
