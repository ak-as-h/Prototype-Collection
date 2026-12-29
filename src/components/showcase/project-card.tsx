import Link from "next/link";
import { AlertTriangle, ArrowRight, ExternalLink, Globe } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProjectPreview } from "@/components/shared/project-preview";
import {
  cn,
  ensureHttpUrl,
  getDisplayDomain,
  getStatusTone,
  truncateWords,
} from "@/lib/utils";
import type { ProjectPublic } from "@/lib/types";

interface ProjectCardProps {
  project: ProjectPublic;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const liveHref = ensureHttpUrl(project.liveUrl);
  const displayDomain = getDisplayDomain(project.liveUrl);
  const statusTone = getStatusTone(project.status);
  const isBroken = project.linkStatus === "broken";
  const summary = truncateWords(project.shortDescription, 45);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <Link href={`/projects/${project.slug}`} className="block focus:outline-none">
        <ProjectPreview
          name={project.name}
          industryName={project.industryName}
          productType={project.productType}
          liveUrl={project.liveUrl}
          thumbnailUrl={project.thumbnailUrl}
          linkStatus={project.linkStatus}
          aspect="card"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {/* Top meta row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="font-medium text-slate-700">
              {project.industryName}
            </Badge>
            <Badge variant="secondary" className="text-slate-600">
              {project.productType}
            </Badge>
          </div>
          <Badge
            variant={isBroken ? "red" : statusTone}
            className="shrink-0 whitespace-nowrap"
          >
            {isBroken ? (
              <>
                <AlertTriangle className="h-3 w-3" />
                Check Link
              </>
            ) : (
              <>
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    statusTone === "emerald"
                      ? "bg-emerald-500"
                      : statusTone === "amber"
                      ? "bg-amber-500"
                      : statusTone === "blue"
                      ? "bg-blue-500"
                      : statusTone === "red"
                      ? "bg-red-500"
                      : "bg-slate-400"
                  )}
                />
                {project.status}
              </>
            )}
          </Badge>
        </div>

        {/* Title & description */}
        <Link href={`/projects/${project.slug}`} className="mt-3.5 block focus:outline-none">
          <h3
            className="text-[17px] font-semibold leading-snug tracking-tight text-slate-900 transition-colors group-hover:text-blue-700 line-clamp-1"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {project.name}
          </h3>
        </Link>

        <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-slate-600 line-clamp-3">
          {summary || `${project.name} prototype built for ${project.industryName}.`}
        </p>

        {/* Live URL indicator */}
        {displayDomain ? (
          <div className="mt-4 flex items-center gap-1.5 rounded-md bg-slate-50 px-2.5 py-1.5 text-[11.5px] text-slate-500 border border-slate-100">
            <Globe className="h-3 w-3 shrink-0 text-slate-400" />
            <span className="truncate font-mono">{displayDomain}</span>
          </div>
        ) : null}

        {/* Action buttons */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 pt-1">
          {liveHref ? (
            <Button asChild variant="primary" size="sm" className="w-full">
              <a
                href={liveHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open live demo for ${project.name} in a new tab`}
              >
                View Live Demo
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          ) : (
            <Button variant="outline" size="sm" className="w-full" disabled>
              No Live Link
            </Button>
          )}
          <Button asChild variant="outline" size="sm" className="w-full">
            <Link href={`/projects/${project.slug}`}>
              View Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
