import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { upsertImportedProjects } from "@/lib/store/repository";
import { composeProjectDescription, inspectLiveSite, resolveWebsiteThumbnail } from "@/lib/enricher";
import { getSafeErrorMessage } from "@/lib/utils";
import type { SourceType } from "@/lib/types";

const rowSchema = z.object({
  serialNo: z.number().int().nullable().optional(),
  name: z.string().trim().min(1),
  industryRaw: z.string().trim().optional().default(""),
  industryName: z.string().trim().min(1),
  productType: z.string().trim().min(1).default("CRM"),
  status: z.string().trim().min(1).default("Working Demo"),
  liveUrl: z.string().trim().default(""),
  workDoneBy: z.string().trim().optional().default(""),
  shortDescription: z.string().trim().optional().default(""),
  overview: z.string().trim().optional().default(""),
  isDescriptionDraft: z.boolean().optional().default(true),
  thumbnailUrl: z.string().trim().optional().default(""),
});

const commitSchema = z.object({
  sourceType: z.enum(["google_sheet", "xlsx", "csv", "docx", "pdf", "manual"]),
  sourceName: z.string().trim().min(1).max(300),
  sourceRef: z.string().trim().optional().default(""),
  updateExisting: z.boolean().default(true),
  enrichLiveSites: z.boolean().default(true),
  rows: z.array(rowSchema).min(1, "Select at least one row to import."),
});

export async function POST(req: Request) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const parsed = commitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid import payload." },
        { status: 400 }
      );
    }

    const { sourceType, sourceName, sourceRef, updateExisting, enrichLiveSites, rows } = parsed.data;

    const prepared = [];
    for (let i = 0; i < rows.length; i += 4) {
      const batch = rows.slice(i, i + 4);
      const enrichedBatch = await Promise.all(
        batch.map(async (row) => {
          if (!enrichLiveSites || !row.liveUrl) {
            return {
              serialNo: row.serialNo ?? null,
              name: row.name,
              industryName: row.industryName,
              rawIndustry: row.industryRaw || row.industryName,
              productType: row.productType,
              status: row.status,
              liveUrl: row.liveUrl,
              workDoneBy: row.workDoneBy,
              shortDescription: row.shortDescription,
              overview: row.overview || row.shortDescription,
              isDescriptionDraft: row.isDescriptionDraft,
              isVerified: !row.isDescriptionDraft,
              thumbnailUrl: row.thumbnailUrl,
              sourceRef: sourceRef || sourceName,
            };
          }

          const inspection = await inspectLiveSite(row.liveUrl);
          const thumbnail =
            row.thumbnailUrl ||
            (await resolveWebsiteThumbnail(row.liveUrl, inspection.ogImage));
          const isAutoPlaceholder =
            !row.shortDescription ||
            row.shortDescription.includes("Pending live metadata verification");
          const desc = isAutoPlaceholder
            ? composeProjectDescription({
                name: row.name,
                industryName: row.industryName,
                productType: row.productType,
                pageTitle: inspection.pageTitle,
                metaDescription: inspection.metaDescription,
                h1: inspection.h1,
                reachable: inspection.reachable,
              })
            : null;

          return {
            serialNo: row.serialNo ?? null,
            name: row.name,
            industryName: row.industryName,
            rawIndustry: row.industryRaw || row.industryName,
            productType: row.productType,
            status: row.status,
            liveUrl: row.liveUrl,
            workDoneBy: row.workDoneBy,
            shortDescription: desc ? desc.shortDescription : row.shortDescription,
            overview: desc ? desc.overview : row.overview || row.shortDescription,
            isDescriptionDraft: desc ? desc.isDescriptionDraft : row.isDescriptionDraft,
            isVerified: desc ? desc.isVerified : !row.isDescriptionDraft,
            thumbnailUrl: thumbnail,
            linkStatus: inspection.linkStatus,
            linkHttpStatus: inspection.httpStatus,
            linkCheckedAt: new Date().toISOString(),
            pageTitle: inspection.pageTitle,
            metaDescription: inspection.metaDescription,
            sourceRef: sourceRef || sourceName,
          };
        })
      );
      prepared.push(...enrichedBatch);
    }

    const result = await upsertImportedProjects({
      items: prepared,
      sourceType: sourceType as SourceType,
      sourceName,
      updateExisting,
      importedBy: auth.admin.email,
    });

    return NextResponse.json({
      ok: true,
      ...result,
      message: `Import complete: ${result.createdCount} added, ${result.updatedCount} updated, ${result.skippedCount} skipped.`,
    });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
