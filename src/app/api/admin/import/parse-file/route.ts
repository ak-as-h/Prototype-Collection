import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import {
  buildPreviewRowsWithDuplicates,
  parseDocxBuffer,
  parsePdfBuffer,
  parseSpreadsheetBuffer,
} from "@/lib/parsers/documents";
import { listProjectsAdmin } from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";
import type { SourceType } from "@/lib/types";

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

export async function POST(req: Request) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please upload a file." }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "Uploaded file must be 15 MB or smaller." }, { status: 400 });
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const buffer = Buffer.from(await file.arrayBuffer());
    let rawProjects = [];
    let sourceType: SourceType = "xlsx";
    let rawTextPreview = "";

    if (ext === "xlsx" || ext === "xls" || ext === "csv") {
      sourceType = ext === "csv" ? "csv" : "xlsx";
      const parsed = parseSpreadsheetBuffer(buffer);
      rawProjects = parsed.projects;
      rawTextPreview = parsed.headers.join(" | ");
    } else if (ext === "docx") {
      sourceType = "docx";
      const parsed = await parseDocxBuffer(buffer);
      rawProjects = parsed.projects;
      rawTextPreview = parsed.rawTextPreview;
    } else if (ext === "pdf") {
      sourceType = "pdf";
      const parsed = await parsePdfBuffer(buffer);
      rawProjects = parsed.projects;
      rawTextPreview = parsed.rawTextPreview;
    } else {
      return NextResponse.json(
        { error: "Unsupported file format. Please upload .xlsx, .xls, .csv, .docx, or .pdf." },
        { status: 400 }
      );
    }

    const existing = await listProjectsAdmin();
    const previewRows = buildPreviewRowsWithDuplicates(rawProjects, existing);

    if (previewRows.length === 0) {
      return NextResponse.json(
        {
          error:
            "No project records could be extracted from this file. Check that it contains columns or labeled entries for project name, industry, status, and live URL.",
          rawTextPreview,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      sourceType,
      sourceName: file.name,
      totalExtracted: previewRows.length,
      duplicateCount: previewRows.filter((r) => Boolean(r.duplicateMatch)).length,
      previewRows,
      rawTextPreview,
    });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
