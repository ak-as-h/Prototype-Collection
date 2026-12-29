import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { enrichProjectFromLiveUrl } from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { id } = await context.params;
    const project = await enrichProjectFromLiveUrl(id);
    return NextResponse.json({ project });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
