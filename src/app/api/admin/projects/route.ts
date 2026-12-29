import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { createProject, listProjectsAdmin } from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";

export const dynamic = "force-dynamic";

const projectSchema = z.object({
  serialNo: z.number().int().nullable().optional(),
  name: z.string().trim().min(1, "Project name is required").max(160),
  slug: z.string().trim().max(120).optional(),
  industryName: z.string().trim().min(1, "Industry is required").max(120),
  productType: z.string().trim().min(1).max(80).default("CRM"),
  status: z.string().trim().min(1).max(60).default("Working Demo"),
  liveUrl: z.string().trim().max(500).default(""),
  thumbnailUrl: z.string().trim().max(800).optional().default(""),
  thumbnailStoragePath: z.string().trim().max(500).optional().default(""),
  shortDescription: z.string().trim().max(800).optional().default(""),
  overview: z.string().trim().max(4000).optional().default(""),
  businessProblems: z.array(z.string().trim()).optional().default([]),
  keyFunctionalities: z.array(z.string().trim()).optional().default([]),
  businessBenefits: z.array(z.string().trim()).optional().default([]),
  isDescriptionDraft: z.boolean().optional().default(false),
  isVerified: z.boolean().optional().default(true),
  published: z.boolean().optional().default(true),
  workDoneBy: z.string().trim().max(120).optional().default(""),
  internalNotes: z.string().trim().max(2000).optional().default(""),
});

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const projects = await listProjectsAdmin();
    return NextResponse.json({ projects });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await req.json();
    const parsed = projectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid project fields." },
        { status: 400 }
      );
    }
    const created = await createProject({
      ...parsed.data,
      sourceType: "manual",
      sourceRef: `Manual entry by ${auth.admin.email}`,
    });
    return NextResponse.json({ project: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
