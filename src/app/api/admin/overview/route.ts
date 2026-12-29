import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import {
  computeAdminStats,
  getGoogleSheetSettings,
  getStorageBackend,
  listEnquiries,
  listImportLogs,
  listIndustries,
  listProjectsAdmin,
} from "@/lib/store/repository";
import { getGoogleAuthStatus } from "@/lib/parsers/google-sheets";
import { getSafeErrorMessage } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const [projects, industries, enquiries, importLogs, sheetSettings] = await Promise.all([
      listProjectsAdmin(),
      listIndustries(),
      listEnquiries(),
      listImportLogs(),
      getGoogleSheetSettings(),
    ]);

    const stats = computeAdminStats(projects, enquiries);

    return NextResponse.json({
      user: auth.admin,
      backend: getStorageBackend(),
      googleAuth: getGoogleAuthStatus(),
      sheetSettings,
      stats,
      projects,
      industries,
      enquiries,
      importLogs,
    });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
