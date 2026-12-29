import { SiteHeader } from "@/components/showcase/site-header";
import { SiteFooter } from "@/components/showcase/site-footer";
import { ShowcaseClient } from "@/components/showcase/showcase-client";
import {
  computePublicStats,
  listIndustries,
  listProjectsPublic,
} from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [projects, industries] = await Promise.all([
    listProjectsPublic(),
    listIndustries(),
  ]);
  const stats = computePublicStats(projects);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <div className="flex-1">
        <ShowcaseClient
          initialProjects={projects}
          industries={industries}
          stats={stats}
        />
      </div>
      <SiteFooter />
    </div>
  );
}
