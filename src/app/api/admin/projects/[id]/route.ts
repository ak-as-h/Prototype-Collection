import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import {
  deleteProject,
  getProjectByIdAdmin,
  updateProject,
} from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";

const patchSchema = z.object({
  serialNo: z.number().int().nullable().optional(),
  name: z.string().trim().min(1).max(160).optional(),
  slug: z.string().trim().max(120).optional(),
  industryName: z.string().trim().min(1).max(120).optional(),
  productType: z.string().trim().min(1).max(80).optional(),
  status: z.string().trim().min(1).max(60).optional(),
  liveUrl: z.string().trim().max(500).optional(),
  thumbnailUrl: z.string().trim().max(800).optional(),
  thumbnailStoragePath: z.string().trim().max(500).optional(),
  shortDescription: z.string().trim().max(800).optional(),
  overview: z.string().trim().max(4000).optional(),
  businessProblems: z.array(z.string().trim()).optional(),
  keyFunctionalities: z.array(z.string().trim()).optional(),
  businessBenefits: z.array(z.string().trim()).optional(),
  isDescriptionDraft: z.boolean().optional(),
  isVerified: z.boolean().optional(),
  published: z.boolean().optional(),
  workDoneBy: z.string().trim().max(120).optional(),
  internalNotes: z.string().trim().max(2000).optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await context.params;
  const project = await getProjectByIdAdmin(id);
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ project });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }
    const updated = await updateProject(id, parsed.data);
    return NextResponse.json({ project: updated });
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
    await deleteProject(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
