import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { enrichProjectFromLiveUrl, listProjectsAdmin } from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";

export async function POST() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const projects = await listProjectsAdmin();
    const withUrls = projects.filter((p) => Boolean(p.liveUrl));

    // Process in small parallel batches of 4 to avoid overwhelming external hosts
    const results = [];
    for (let i = 0; i < withUrls.length; i += 4) {
      const batch = withUrls.slice(i, i + 4);
      const settled = await Promise.allSettled(
        batch.map((p) => enrichProjectFromLiveUrl(p.id))
      );
      for (const s of settled) {
        if (s.status === "fulfilled") results.push(s.value);
      }
    }

    return NextResponse.json({
      checked: withUrls.length,
      updated: results.length,
      live: results.filter((r) => r.linkStatus === "live" || r.linkStatus === "redirected").length,
      broken: results.filter((r) => r.linkStatus === "broken").length,
    });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
