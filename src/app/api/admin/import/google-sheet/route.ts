import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { fetchGoogleSheetData } from "@/lib/parsers/google-sheets";
import {
  buildPreviewRowsWithDuplicates,
  mapTabularRowsToProjects,
} from "@/lib/parsers/documents";
import { listProjectsAdmin } from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";

const schema = z.object({
  sheetUrl: z.string().trim().min(10, "Please enter a valid Google Sheets URL."),
  oauthAccessToken: z.string().trim().optional(),
  range: z.string().trim().optional(),
});

export async function POST(req: Request) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid Google Sheets URL." },
        { status: 400 }
      );
    }

    const sheet = await fetchGoogleSheetData({
      sheetUrl: parsed.data.sheetUrl,
      oauthAccessToken: parsed.data.oauthAccessToken,
      range: parsed.data.range,
    });
    const rawProjects = mapTabularRowsToProjects(sheet.headers, sheet.rows);
    const existing = await listProjectsAdmin();
    const previewRows = buildPreviewRowsWithDuplicates(rawProjects, existing);

    if (previewRows.length === 0) {
      return NextResponse.json(
        { error: "The spreadsheet was read, but no project rows were found." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      sourceType: "google_sheet",
      sourceName: sheet.title,
      authMethod: sheet.authMethod,
      sheetUrl: sheet.sheetUrl,
      totalExtracted: previewRows.length,
      duplicateCount: previewRows.filter((r) => Boolean(r.duplicateMatch)).length,
      previewRows,
    });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 400 });
  }
}
