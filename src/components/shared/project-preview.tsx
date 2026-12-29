"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Globe } from "lucide-react";
import { getIndustryAccent } from "@/lib/normalize";
import { cn, ensureHttpUrl, getDisplayDomain } from "@/lib/utils";
import type { LinkStatus } from "@/lib/types";
import { IndustryIcon } from "./industry-icon";

interface ProjectPreviewProps {
  name: string;
  industryName: string;
  productType: string;
  liveUrl: string;
  thumbnailUrl?: string;
  linkStatus?: LinkStatus;
  aspect?: "card" | "hero";
  className?: string;
  enableLiveScreenshot?: boolean;
}

export function ProjectPreview({
  name,
  industryName,
  productType,
  liveUrl,
  thumbnailUrl,
  linkStatus = "unknown",
  aspect = "card",
  className,
  enableLiveScreenshot = true,
}: ProjectPreviewProps) {
  const validUrl = ensureHttpUrl(liveUrl);
  const domain = getDisplayDomain(liveUrl);
  const accent = getIndustryAccent(industryName);

  const candidateSrcs = useMemo(() => {
    const list: string[] = [];
    if (thumbnailUrl && thumbnailUrl.trim()) {
      list.push(thumbnailUrl.trim());
    }
    if (enableLiveScreenshot && validUrl && linkStatus !== "broken") {
      // Automatic website screenshot fallback (thum.io requires no API key)
      list.push(`https://image.thum.io/get/width/1200/crop/750/noanimate/${validUrl}`);
    }
    return list;
  }, [thumbnailUrl, enableLiveScreenshot, validUrl, linkStatus]);

  const [srcIndex, setSrcIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const activeSrc = candidateSrcs[srcIndex] || "";
  const showPlaceholder = !activeSrc;

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden border-b border-slate-200/80 bg-slate-100 select-none",
        aspect === "card" ? "aspect-[16/10]" : "aspect-[16/9] rounded-xl border",
        className
      )}
    >
      {/* Industry-specific architectural placeholder (always rendered underneath or when image unavailable) */}
      <div
        className="absolute inset-0 flex flex-col justify-between p-4"
        style={{ backgroundColor: accent.surface }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage: `radial-gradient(${accent.patternColor} 0.9px, transparent 0.9px)`,
            backgroundSize: "18px 18px",
          }}
        />
        {/* Subtle browser chrome hint */}
        <div className="relative z-10 flex items-center justify-between gap-2 rounded-md border border-slate-200/80 bg-white/90 px-2.5 py-1.5 backdrop-blur-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-300" />
            <span className="h-2 w-2 rounded-full bg-slate-300" />
            <span className="h-2 w-2 rounded-full bg-slate-300" />
          </div>
          <div className="flex min-w-0 items-center gap-1.5 text-[10px] font-medium text-slate-500">
            <Globe className="h-2.5 w-2.5 shrink-0" />
            <span className="truncate">{domain || "prototype preview"}</span>
          </div>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-600">
            {productType}
          </span>
        </div>

        {/* Center emblem */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center text-center py-2">
          <div
            className={cn(
              "flex items-center justify-center rounded-xl border bg-white shadow-xs",
              accent.border,
              aspect === "hero" ? "h-16 w-16" : "h-12 w-12"
            )}
          >
            <IndustryIcon
              industryName={industryName}
              className={cn(accent.text, aspect === "hero" ? "h-7 w-7" : "h-5 w-5")}
              strokeWidth={1.75}
            />
          </div>
          <p
            className={cn(
              "mt-3 font-semibold tracking-tight text-slate-800 line-clamp-1 max-w-[85%]",
              aspect === "hero" ? "text-lg" : "text-sm"
            )}
          >
            {name}
          </p>
          <p className={cn("mt-0.5 text-[11px] font-medium", accent.text)}>
            {industryName}
          </p>
        </div>

        {/* Minimal wireframe bar hints */}
        <div className="relative z-10 grid grid-cols-3 gap-2 opacity-60">
          <div className="h-1.5 rounded-full bg-slate-300/70" />
          <div className="h-1.5 rounded-full bg-slate-300/50" />
          <div className="h-1.5 rounded-full bg-slate-300/70" />
        </div>
      </div>

      {/* Actual screenshot / uploaded thumbnail */}
      {!showPlaceholder ? (
        <>
          {!loaded ? (
            <div className="absolute inset-0 animate-pulse bg-slate-200/40" aria-hidden="true" />
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={activeSrc}
            alt={`${name} — ${industryName} ${productType} preview`}
            loading={aspect === "hero" ? "eager" : "lazy"}
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => {
              setLoaded(false);
              setSrcIndex((prev) => prev + 1);
            }}
            className={cn(
              "absolute inset-0 h-full w-full object-cover object-top transition-all duration-300",
              loaded ? "opacity-100" : "opacity-0",
              aspect === "card" ? "group-hover:scale-[1.02]" : ""
            )}
          />
        </>
      ) : null}

      {/* Broken link warning overlay pill */}
      {linkStatus === "broken" ? (
        <div className="absolute bottom-2.5 left-2.5 z-20 inline-flex items-center gap-1 rounded-full border border-red-200 bg-white/95 px-2 py-0.5 text-[10px] font-medium text-red-700 shadow-xs backdrop-blur-xs">
          <AlertTriangle className="h-3 w-3" />
          Link unreachable
        </div>
      ) : null}
    </div>
  );
}
