import { NextResponse } from "next/server";
import { getProjectBySlugPublic, listProjectsPublic } from "@/lib/store/repository";
import { getSafeErrorMessage } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const project = await getProjectBySlugPublic(slug);
    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }
    const all = await listProjectsPublic();
    const related = all
      .filter((p) => p.id !== project.id && p.industryName === project.industryName)
      .slice(0, 3);
    return NextResponse.json({ project, related });
  } catch (err) {
    return NextResponse.json({ error: getSafeErrorMessage(err) }, { status: 500 });
  }
}
