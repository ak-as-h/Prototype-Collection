import { ExternalLink, Globe } from "lucide-react";
import type { PrototypeItem } from "../types";
import { IndustryIcon } from "./IndustryIcon";

function getDisplayUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./i, "");
    const path = parsed.pathname.replace(/\/+$/, "");
    return path && path !== "/" ? `${host}${path}` : host;
  } catch {
    return url;
  }
}

export function PrototypeCard({ item }: { item: PrototypeItem }) {
  const hasLink = Boolean(item.liveUrl && /^https?:\/\//i.test(item.liveUrl));

  return (
    <article className="flex h-full flex-col rounded-lg border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-blue-100 bg-blue-50/70">
          <IndustryIcon industry={item.industry} />
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-[15px] font-semibold leading-snug text-slate-900">
            {item.name}
          </h2>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            {item.industry}
          </p>
        </div>
      </div>

      <p className="mt-3.5 text-[13px] leading-relaxed text-slate-600">
        {item.description}
      </p>

      <div className="mt-auto pt-5 space-y-2.5">
        <div className="flex items-center gap-1.5 rounded border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500">
          <Globe className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="truncate font-mono">
            {hasLink ? getDisplayUrl(item.liveUrl) : "Live link unavailable"}
          </span>
        </div>

        {hasLink ? (
          <a
            href={item.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-blue-700 px-3 text-xs font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40"
          >
            View Live Demo
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : (
          <span className="inline-flex h-9 w-full items-center justify-center rounded-md border border-slate-200 bg-slate-100 px-3 text-xs font-medium text-slate-400">
            Demo Unavailable
          </span>
        )}
      </div>
    </article>
  );
}
