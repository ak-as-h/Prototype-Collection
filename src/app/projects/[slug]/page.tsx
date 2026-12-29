import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Globe,
  Info,
  Layers,
  ShieldCheck,
  Target,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SiteHeader } from "@/components/showcase/site-header";
import { SiteFooter } from "@/components/showcase/site-footer";
import { ProjectPreview } from "@/components/shared/project-preview";
import { ProjectDetailActions } from "@/components/showcase/project-detail-actions";
import { ProjectCard } from "@/components/showcase/project-card";
import {
  getProjectBySlugPublic,
  listProjectsPublic,
} from "@/lib/store/repository";
import { ensureHttpUrl, getDisplayDomain, getStatusTone } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlugPublic(slug);
  if (!project) {
    return { title: "Project Not Found" };
  }
  return {
    title: `${project.name} — ${project.industryName} ${project.productType}`,
    description:
      project.shortDescription ||
      `${project.name} is a ${project.productType} prototype built by ReachUs for the ${project.industryName} industry.`,
    openGraph: {
      title: `${project.name} | ReachUs Prototype Showcase`,
      description: project.shortDescription,
      type: "article",
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [project, allProjects] = await Promise.all([
    getProjectBySlugPublic(slug),
    listProjectsPublic(),
  ]);

  if (!project) notFound();

  const related = allProjects
    .filter((p) => p.id !== project.id && p.industryName === project.industryName)
    .slice(0, 3);

  const liveHref = ensureHttpUrl(project.liveUrl);
  const displayDomain = getDisplayDomain(project.liveUrl);
  const statusTone = getStatusTone(project.status);
  const isBroken = project.linkStatus === "broken";

  const potentialBenefits =
    project.businessBenefits.length > 0
      ? project.businessBenefits
      : [
          `Centralized ${project.productType} workflows designed specifically for ${project.industryName} teams.`,
          "Reduced manual coordination through structured records and modern web accessibility.",
          "Flexible foundation that ReachUs can customize around your exact operational requirements and integrations.",
        ];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Showcase
          </Link>
          <span className="text-slate-300">/</span>
          <span>{project.industryName}</span>
          <span className="text-slate-300">/</span>
          <span className="font-medium text-slate-900 truncate max-w-[260px]">
            {project.name}
          </span>
        </nav>

        {/* Hero header */}
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7 space-y-5">
            <ProjectPreview
              name={project.name}
              industryName={project.industryName}
              productType={project.productType}
              liveUrl={project.liveUrl}
              thumbnailUrl={project.thumbnailUrl}
              linkStatus={project.linkStatus}
              aspect="hero"
            />
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="text-slate-700 font-medium">
                {project.industryName}
              </Badge>
              <Badge variant="secondary">{project.productType}</Badge>
              <Badge variant={isBroken ? "red" : statusTone}>
                {isBroken ? (
                  <>
                    <AlertTriangle className="h-3 w-3" />
                    Link Unreachable
                  </>
                ) : (
                  project.status
                )}
              </Badge>
              {project.isVerified ? (
                <Badge variant="blue">
                  <ShieldCheck className="h-3 w-3" />
                  Verified Live
                </Badge>
              ) : null}
            </div>

            <div>
              <h1
                className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {project.name}
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                {project.shortDescription}
              </p>
            </div>

            <ProjectDetailActions
              projectId={project.id}
              projectName={project.name}
              industryName={project.industryName}
              liveUrl={project.liveUrl}
            />

            {/* Snapshot meta card */}
            <Card className="bg-slate-50/70">
              <CardContent className="p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Industry</span>
                  <span className="font-medium text-slate-900">{project.industryName}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Product Type</span>
                  <span className="font-medium text-slate-900">{project.productType}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Current Status</span>
                  <span className="font-medium text-slate-900">{project.status}</span>
                </div>
                {displayDomain ? (
                  <>
                    <Separator />
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500 shrink-0">Live Link</span>
                      <a
                        href={liveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-w-0 items-center gap-1 font-mono text-[11px] font-medium text-blue-700 hover:underline"
                      >
                        <Globe className="h-3 w-3 shrink-0" />
                        <span className="truncate">{displayDomain}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                  </>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Structured Details Grid */}
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Info className="h-4 w-4 text-blue-700" />
                  Project Overview
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-slate-600 space-y-3">
                <p>{project.overview || project.shortDescription}</p>
                {project.pageTitle ? (
                  <p className="rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
                    Verified live application title:{" "}
                    <span className="font-medium text-slate-700">{project.pageTitle}</span>
                  </p>
                ) : null}
              </CardContent>
            </Card>

            {project.businessProblems.length > 0 ? (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Target className="h-4 w-4 text-amber-600" />
                    Business Problems Addressed
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5 text-sm text-slate-600">
                    {project.businessProblems.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ) : null}

            {project.keyFunctionalities.length > 0 ? (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Layers className="h-4 w-4 text-blue-700" />
                    Key Functionalities
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="grid gap-2.5 text-sm text-slate-600 sm:grid-cols-2">
                    {project.keyFunctionalities.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50/60 p-3"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ) : null}
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                  Potential Business Benefits
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 text-sm text-slate-600">
                  {potentialBenefits.map((benefit, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="border-blue-200/80 bg-blue-50/40">
              <CardContent className="p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Need this tailored to your business?
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Our engineering team can adapt {project.name} with your branding, custom workflows, third-party integrations, and role permissions.
                </p>
                <ProjectDetailActions
                  projectId={project.id}
                  projectName={project.name}
                  industryName={project.industryName}
                  liveUrl=""
                  hideDemoButton
                  fullWidthEnquiry
                />
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Related Projects */}
        {related.length > 0 ? (
          <section className="mt-14 border-t border-slate-200 pt-10">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h2
                  className="text-xl font-semibold tracking-tight text-slate-900"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Related in {project.industryName}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Explore other ReachUs prototypes in the same industry.
                </p>
              </div>
              <Link
                href="/"
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
              >
                View all solutions
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ProjectCard key={item.id} project={item} />
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
