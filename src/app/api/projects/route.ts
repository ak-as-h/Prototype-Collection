import { NextResponse } from "next/server";
import {
  computePublicStats,
  listIndustries,
  listProjectsPublic,
} from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [projects, industries] = await Promise.all([
      listProjectsPublic(),
      listIndustries(),
    ]);
    const stats = computePublicStats(projects);
    const activeIndustries = industries.filter((i) => (i.projectCount || 0) > 0);
    return NextResponse.json({
      projects,
      industries: activeIndustries,
      stats,
    });
  } catch (err) {
    return NextResponse.json(
      { error: getSafeErrorMessage(err) },
      { status: 500 }
    );
  }
}
