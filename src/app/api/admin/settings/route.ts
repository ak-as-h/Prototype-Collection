import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { updateGoogleSheetSettings } from "@/lib/store/repository";
import { extractSpreadsheetId, getSafeErrorMessage } from "@/lib/utils";

const schema = z.object({
  defaultUrl: z.string().trim().min(10),
});

export async function PATCH(req: Request) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success || !extractSpreadsheetId(parsed.data.defaultUrl)) {
      return NextResponse.json(
        { error: "Please provide a valid Google Sheets URL." },
        { status: 400 }
      );
    }
    const settings = await updateGoogleSheetSettings({
      defaultUrl: parsed.data.defaultUrl,
    });
    return NextResponse.json({ sheetSettings: settings });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
