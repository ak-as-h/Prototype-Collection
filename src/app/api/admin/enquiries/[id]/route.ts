import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { deleteEnquiry, updateEnquiry } from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";

const schema = z.object({
  status: z.enum(["new", "contacted", "qualified", "archived"]).optional(),
  adminNotes: z.string().trim().max(2000).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid enquiry update." }, { status: 400 });
    }
    const enquiry = await updateEnquiry(id, parsed.data);
    return NextResponse.json({ enquiry });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { id } = await context.params;
    await deleteEnquiry(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
