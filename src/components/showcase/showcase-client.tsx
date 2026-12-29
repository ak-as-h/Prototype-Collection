"use client";

import { useMemo, useState } from "react";
import {
  Boxes,
  CheckCircle2,
  Filter,
  Globe,
  Layers,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProjectCard } from "./project-card";
import { cn } from "@/lib/utils";
import type { Industry, PortfolioStats, ProjectPublic } from "@/lib/types";

interface ShowcaseClientProps {
  initialProjects: ProjectPublic[];
  industries: Industry[];
  stats: PortfolioStats;
}

export function ShowcaseClient({
  initialProjects,
  industries,
  stats,
}: ShowcaseClientProps) {
  const [search, setSearch] = useState("");
  const [selectedIndustry, setSelectedIndustry] = useState("all");
  const [selectedProductType, setSelectedProductType] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const industryOptions = useMemo(() => {
    const names = new Set<string>();
    for (const i of industries) {
      if ((i.projectCount || 0) > 0) names.add(i.name);
    }
    for (const p of initialProjects) {
      if (p.industryName) names.add(p.industryName);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [industries, initialProjects]);

  const productTypes = useMemo(() => {
    return Array.from(new Set(initialProjects.map((p) => p.productType).filter(Boolean))).sort();
  }, [initialProjects]);

  const statuses = useMemo(() => {
    return Array.from(new Set(initialProjects.map((p) => p.status).filter(Boolean))).sort();
  }, [initialProjects]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialProjects.filter((p) => {
      if (selectedIndustry !== "all" && p.industryName !== selectedIndustry) return false;
      if (selectedProductType !== "all" && p.productType !== selectedProductType) return false;
      if (selectedStatus !== "all" && p.status !== selectedStatus) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.industryName.toLowerCase().includes(q) ||
        p.productType.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.liveUrl.toLowerCase().includes(q)
      );
    });
  }, [initialProjects, search, selectedIndustry, selectedProductType, selectedStatus]);

  const hasFilters =
    search.trim() !== "" ||
    selectedIndustry !== "all" ||
    selectedProductType !== "all" ||
    selectedStatus !== "all";

  function clearFilters() {
    setSearch("");
    setSelectedIndustry("all");
    setSelectedProductType("all");
    setSelectedStatus("all");
  }

  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {/* Compact Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 py-12 sm:py-16">
        <div className="pointer-events-none absolute inset-0 bg-grid-subtle opacity-[0.35] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_80%)]" />
        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-blue-700" />
              ReachUs Software &amp; Automation Portfolio
            </div>
            <h1
              className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Explore Our Solutions
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-[17px]">
              Discover innovative software solutions built to transform businesses across industries.
            </p>
          </div>

          {/* Compact Dynamic Statistics Bar */}
          <div
            id="metrics"
            className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4"
            aria-label="Portfolio statistics"
          >
            <StatTile
              icon={<Layers className="h-4 w-4 text-blue-700" />}
              label="Total Projects"
              value={stats.totalProjects}
            />
            <StatTile
              icon={<Globe className="h-4 w-4 text-slate-700" />}
              label="Industries"
              value={stats.industriesCovered}
            />
            <StatTile
              icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
              label="Working Demos"
              value={stats.workingDemos}
            />
            <StatTile
              icon={<Boxes className="h-4 w-4 text-indigo-600" />}
              label="Categories"
              value={stats.productCategories}
            />
          </div>
        </div>
      </section>

      {/* Search & Filters */}
      <section id="solutions" className="pt-8">
        <div className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs sm:p-4">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects, industries, or solutions…"
                aria-label="Search prototypes"
                className="pl-9 pr-8"
              />
              {search ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <div className="md:col-span-3">
              <Select value={selectedIndustry} onValueChange={setSelectedIndustry}>
                <SelectTrigger aria-label="Filter by industry">
                  <SelectValue placeholder="All Industries" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Industries</SelectItem>
                  {industryOptions.map((ind) => (
                    <SelectItem key={ind} value={ind}>
                      {ind}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select value={selectedProductType} onValueChange={setSelectedProductType}>
                <SelectTrigger aria-label="Filter by product type">
                  <SelectValue placeholder="Product Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {productTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger aria-label="Filter by status">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {statuses.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Dynamic Industry Category Pills */}
        <div
          id="industries"
          className="mt-5 flex items-center gap-2 overflow-x-auto pb-2"
          role="tablist"
          aria-label="Filter by industry category"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedIndustry === "all"}
            onClick={() => setSelectedIndustry("all")}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer",
              selectedIndustry === "all"
                ? "border-slate-900 bg-slate-900 text-white shadow-2xs"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
            )}
          >
            All Industries
            <span
              className={cn(
                "rounded-full px-1.5 py-0.2 text-[10px]",
                selectedIndustry === "all"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-500"
              )}
            >
              {initialProjects.length}
            </span>
          </button>

          {industryOptions.map((ind) => {
            const count = initialProjects.filter((p) => p.industryName === ind).length;
            const active = selectedIndustry === ind;
            return (
              <button
                key={ind}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedIndustry(ind)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer",
                  active
                    ? "border-blue-700 bg-blue-700 text-white shadow-2xs"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                )}
              >
                {ind}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10px]",
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Result counter */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <p className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            Showing{" "}
            <span className="font-semibold text-slate-800">{filteredProjects.length}</span>{" "}
            of <span className="font-semibold text-slate-800">{initialProjects.length}</span>{" "}
            {initialProjects.length === 1 ? "solution" : "solutions"}
            {selectedIndustry !== "all" ? (
              <span>
                {" "}
                in <span className="font-medium text-slate-700">{selectedIndustry}</span>
              </span>
            ) : null}
          </p>

          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              <X className="h-3 w-3" />
              Clear filters
            </button>
          ) : null}
        </div>
      </section>

      {/* Responsive Project Card Grid: 1 col mobile, 2 cols tablet, 3 cols desktop */}
      <section className="mt-5 pb-4" aria-label="Prototype showcase grid">
        {initialProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <Layers className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              No prototypes published yet
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">
              Import projects from the ReachUs Google Spreadsheet or upload a project document to populate this showcase dynamically.
            </p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <Search className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              No matching prototypes found
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-slate-500">
              Try adjusting your search keywords or resetting the industry, product type, and status filters.
            </p>
            <Button variant="outline" size="sm" className="mt-5" onClick={clearFilters}>
              Clear all filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function StatTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs min-w-[120px]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
          {label}
        </span>
        {icon}
      </div>
      <p
        className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {value}
      </p>
    </div>
  );
}
