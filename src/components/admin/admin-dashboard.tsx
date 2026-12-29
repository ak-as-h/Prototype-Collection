"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  FileUp,
  FolderKanban,
  Globe,
  Layers,
  Loader2,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ReachUsLogo } from "@/components/brand/reachus-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatRelativeDate, getDisplayDomain } from "@/lib/utils";
import type {
  AdminUser,
  Enquiry,
  GoogleSheetSettings,
  ImportLog,
  Industry,
  PortfolioStats,
  ProjectAdmin,
  StorageBackend,
} from "@/lib/types";
import { ProjectEditorDialog } from "./project-editor-dialog";
import { ImportPanel } from "./import-panel";
import { IndustriesPanel } from "./industries-panel";
import { EnquiriesPanel } from "./enquiries-panel";

interface AdminOverviewData {
  user: AdminUser;
  backend: StorageBackend;
  googleAuth: {
    serviceAccountConfigured: boolean;
    serviceAccountEmail: string | null;
    apiKeyConfigured: boolean;
  };
  sheetSettings: GoogleSheetSettings;
  stats: PortfolioStats;
  projects: ProjectAdmin[];
  industries: Industry[];
  enquiries: Enquiry[];
  importLogs: ImportLog[];
}

export function AdminDashboard({ initialUser }: { initialUser: AdminUser }) {
  const router = useRouter();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [projectSearch, setProjectSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectAdmin | null>(null);
  const [checkingAll, setCheckingAll] = useState(false);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [defaultSheetInput, setDefaultSheetInput] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const json = (await res.json()) as AdminOverviewData;
      if (!res.ok) {
        toast.error((json as unknown as { error?: string }).error || "Failed to load admin data.");
        return;
      }
      setData(json);
      setDefaultSheetInput(json.sheetSettings.defaultUrl);
    } catch {
      toast.error("Network error loading admin dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const res = await fetch("/api/admin/overview", { cache: "no-store" });
        if (!active) return;
        if (res.status === 401) {
          router.push("/admin/login");
          return;
        }
        const json = (await res.json()) as AdminOverviewData;
        if (!active) return;
        if (!res.ok) {
          toast.error((json as unknown as { error?: string }).error || "Failed to load admin data.");
          return;
        }
        setData(json);
        setDefaultSheetInput(json.sheetSettings.defaultUrl);
      } catch {
        if (active) toast.error("Network error loading admin dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [router]);

  const filteredProjects = useMemo(() => {
    if (!data) return [];
    const q = projectSearch.trim().toLowerCase();
    if (!q) return data.projects;
    return data.projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.industryName.toLowerCase().includes(q) ||
        p.productType.toLowerCase().includes(q) ||
        p.workDoneBy.toLowerCase().includes(q) ||
        p.liveUrl.toLowerCase().includes(q)
    );
  }, [data, projectSearch]);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  async function handleTogglePublished(project: ProjectAdmin) {
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !project.published }),
      });
      if (!res.ok) {
        toast.error("Could not update publish state.");
        return;
      }
      toast.success(
        !project.published
          ? `${project.name} published.`
          : `${project.name} moved to hidden.`
      );
      loadData();
    } catch {
      toast.error("Network error.");
    }
  }

  async function handleApproveDraft(project: ProjectAdmin) {
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDescriptionDraft: false, isVerified: true }),
      });
      if (!res.ok) {
        toast.error("Failed to approve description.");
        return;
      }
      toast.success(`Approved description for ${project.name}.`);
      loadData();
    } catch {
      toast.error("Network error.");
    }
  }

  async function handleDeleteProject(project: ProjectAdmin) {
    if (!confirm(`Delete "${project.name}" permanently from the showcase?`)) return;
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Could not delete project.");
        return;
      }
      toast.success(`Deleted ${project.name}.`);
      loadData();
    } catch {
      toast.error("Network error.");
    }
  }

  async function handleEnrichSingle(project: ProjectAdmin) {
    setCheckingId(project.id);
    try {
      const res = await fetch(`/api/admin/projects/${project.id}/enrich`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Link verification failed.");
        return;
      }
      toast.success(
        `${project.name}: ${json.project.linkStatus} (${json.project.linkHttpStatus || "no response"})`
      );
      loadData();
    } catch {
      toast.error("Network error checking live link.");
    } finally {
      setCheckingId(null);
    }
  }

  async function handleCheckAllLinks() {
    setCheckingAll(true);
    try {
      const res = await fetch("/api/admin/projects/enrich-all", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Bulk check failed.");
        return;
      }
      toast.success(
        `Checked ${json.checked} links: ${json.live} live, ${json.broken} broken.`
      );
      loadData();
    } catch {
      toast.error("Network error during bulk check.");
    } finally {
      setCheckingAll(false);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defaultUrl: defaultSheetInput.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Invalid URL.");
        return;
      }
      toast.success("Default Google Sheet URL saved.");
      loadData();
    } catch {
      toast.error("Network error saving settings.");
    } finally {
      setSavingSettings(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <ReachUsLogo href="/admin" subtitle="Admin Panel" size="sm" />
            {data ? (
              <Badge variant={data.backend === "supabase" ? "emerald" : "amber"} className="hidden sm:inline-flex">
                <Database className="h-3 w-3" />
                {data.backend === "supabase" ? "Supabase Connected" : "Local Store Mode"}
              </Badge>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5">
            <Button asChild variant="outline" size="sm">
              <Link href="/" target="_blank">
                View Public Showcase
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <span className="hidden text-xs text-slate-500 md:inline">
              {initialUser.email}
            </span>
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {loading || !data ? (
          <div className="flex items-center justify-center py-24 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading administrator workspace…
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <div className="overflow-x-auto pb-1">
              <TabsList>
                <TabsTrigger value="overview">
                  <Activity className="h-3.5 w-3.5" />
                  Overview
                </TabsTrigger>
                <TabsTrigger value="projects">
                  <FolderKanban className="h-3.5 w-3.5" />
                  Projects ({data.projects.length})
                </TabsTrigger>
                <TabsTrigger value="import">
                  <FileUp className="h-3.5 w-3.5" />
                  Import Data
                </TabsTrigger>
                <TabsTrigger value="industries">
                  <Layers className="h-3.5 w-3.5" />
                  Industries ({data.industries.length})
                </TabsTrigger>
                <TabsTrigger value="enquiries">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Enquiries ({data.stats.newEnquiries || 0} new)
                </TabsTrigger>
                <TabsTrigger value="settings">
                  <Settings className="h-3.5 w-3.5" />
                  Settings
                </TabsTrigger>
              </TabsList>
            </div>

            {/* OVERVIEW */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <KpiCard label="Total Projects" value={data.stats.totalProjects} icon={<Layers className="h-4 w-4 text-blue-700" />} />
                <KpiCard label="Working Demos" value={data.stats.workingDemos} icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />} />
                <KpiCard label="Draft Descriptions" value={data.stats.draftDescriptions || 0} icon={<Sparkles className="h-4 w-4 text-amber-600" />} />
                <KpiCard label="Broken Links" value={data.stats.brokenLinks || 0} icon={<AlertTriangle className="h-4 w-4 text-red-600" />} />
                <KpiCard label="New Enquiries" value={data.stats.newEnquiries || 0} icon={<MessageSquare className="h-4 w-4 text-indigo-600" />} />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Quick Actions</CardTitle>
                    <CardDescription>
                      Keep your prototype portfolio verified, accurate, and up to date.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-2.5">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setEditingProject(null);
                        setEditorOpen(true);
                      }}
                    >
                      <Plus />
                      Add Project
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setActiveTab("import")}
                    >
                      <FileUp />
                      Import Document / Sheet
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCheckAllLinks}
                      disabled={checkingAll}
                    >
                      {checkingAll ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <RefreshCw />
                      )}
                      Verify All Live Links
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Recent Imports</CardTitle>
                    <CardDescription>
                      Last Google Sheet sync: {formatRelativeDate(data.sheetSettings.lastSyncedAt)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {data.importLogs.length === 0 ? (
                      <p className="text-xs text-slate-500">No import logs recorded yet.</p>
                    ) : (
                      <ul className="space-y-2.5 text-xs">
                        {data.importLogs.slice(0, 5).map((log) => (
                          <li
                            key={log.id}
                            className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium text-slate-800">{log.sourceName}</p>
                              <p className="text-[11px] text-slate-500">
                                +{log.createdCount} new · {log.updatedCount} updated · {log.skippedCount} skipped
                              </p>
                            </div>
                            <span className="shrink-0 text-[11px] text-slate-400">
                              {formatRelativeDate(log.createdAt)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* PROJECTS TABLE */}
            <TabsContent value="projects" className="space-y-4">
              <Card>
                <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle>Manage Prototypes</CardTitle>
                    <CardDescription className="mt-1">
                      Developer names and internal notes stay visible only here inside the admin panel.
                    </CardDescription>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-60">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <Input
                        value={projectSearch}
                        onChange={(e) => setProjectSearch(e.target.value)}
                        placeholder="Search name, industry, developer…"
                        className="h-8 pl-8 text-xs"
                      />
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setEditingProject(null);
                        setEditorOpen(true);
                      }}
                    >
                      <Plus />
                      Add Project
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-y border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Project</th>
                        <th className="px-4 py-3">Industry / Type</th>
                        <th className="px-4 py-3">Work Done By</th>
                        <th className="px-4 py-3">Link Health</th>
                        <th className="px-4 py-3">Copy Status</th>
                        <th className="px-4 py-3">Published</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProjects.map((proj) => (
                        <tr key={proj.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">{proj.name}</div>
                            {proj.liveUrl ? (
                              <a
                                href={proj.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-blue-700 hover:underline max-w-[230px] truncate"
                              >
                                <Globe className="h-3 w-3 shrink-0" />
                                <span className="truncate">{getDisplayDomain(proj.liveUrl)}</span>
                              </a>
                            ) : (
                              <span className="text-[11px] text-slate-400">No URL</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              <Badge variant="outline">{proj.industryName}</Badge>
                              <Badge variant="secondary">{proj.productType}</Badge>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {proj.workDoneBy || <span className="text-slate-400">—</span>}
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                proj.linkStatus === "broken"
                                  ? "red"
                                  : proj.linkStatus === "live" || proj.linkStatus === "redirected"
                                  ? "emerald"
                                  : "default"
                              }
                            >
                              {proj.linkStatus}
                              {proj.linkHttpStatus ? ` (${proj.linkHttpStatus})` : ""}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            {proj.isDescriptionDraft ? (
                              <div className="flex items-center gap-1.5">
                                <Badge variant="amber">Draft</Badge>
                                <button
                                  type="button"
                                  onClick={() => handleApproveDraft(proj)}
                                  className="text-[11px] font-medium text-blue-700 hover:underline cursor-pointer"
                                >
                                  Approve
                                </button>
                              </div>
                            ) : (
                              <Badge variant="emerald">Approved</Badge>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <Switch
                              checked={proj.published}
                              onCheckedChange={() => handleTogglePublished(proj)}
                              aria-label={`Publish ${proj.name}`}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Verify live link & refresh metadata"
                                disabled={!proj.liveUrl || checkingId === proj.id}
                                onClick={() => handleEnrichSingle(proj)}
                              >
                                {checkingId === proj.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <RefreshCw className="h-3.5 w-3.5" />
                                )}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Edit project"
                                onClick={() => {
                                  setEditingProject(proj);
                                  setEditorOpen(true);
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                title="Delete project"
                                onClick={() => handleDeleteProject(proj)}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-red-600" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* IMPORT DATA */}
            <TabsContent value="import">
              <ImportPanel
                defaultSheetUrl={data.sheetSettings.defaultUrl}
                googleAuth={data.googleAuth}
                onImported={() => {
                  loadData();
                  setActiveTab("projects");
                }}
              />
            </TabsContent>

            {/* INDUSTRIES */}
            <TabsContent value="industries">
              <IndustriesPanel industries={data.industries} onRefresh={loadData} />
            </TabsContent>

            {/* ENQUIRIES */}
            <TabsContent value="enquiries">
              <EnquiriesPanel enquiries={data.enquiries} onRefresh={loadData} />
            </TabsContent>

            {/* SETTINGS */}
            <TabsContent value="settings" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Data Source &amp; Google Sheets Settings</CardTitle>
                  <CardDescription>
                    Configure the default Google Spreadsheet URL used for refreshes and initial imports.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveSettings} className="space-y-4 max-w-2xl">
                    <div className="space-y-1.5">
                      <Label htmlFor="settings-sheet">Default Google Sheets URL</Label>
                      <Input
                        id="settings-sheet"
                        value={defaultSheetInput}
                        onChange={(e) => setDefaultSheetInput(e.target.value)}
                      />
                    </div>
                    <Button type="submit" variant="primary" size="sm" disabled={savingSettings}>
                      {savingSettings ? <Loader2 className="animate-spin" /> : null}
                      Save Default URL
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Environment &amp; Integration Status</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2 max-w-2xl text-xs">
                  <StatusRow
                    label="Storage Backend"
                    value={data.backend === "supabase" ? "Supabase Postgres + Storage" : "Local JSON Store (.data/)"}
                    ok={data.backend === "supabase"}
                  />
                  <StatusRow
                    label="Google Service Account"
                    value={
                      data.googleAuth.serviceAccountConfigured
                        ? data.googleAuth.serviceAccountEmail || "Configured"
                        : "Not configured (public CSV / OAuth token available)"
                    }
                    ok={data.googleAuth.serviceAccountConfigured}
                  />
                  <StatusRow
                    label="Google Sheets API Key"
                    value={data.googleAuth.apiKeyConfigured ? "Configured" : "Not set"}
                    ok={data.googleAuth.apiKeyConfigured}
                  />
                  <StatusRow
                    label="Admin Authentication"
                    value={data.user.authMode === "supabase" ? "Supabase Auth (app_metadata role)" : "Local Environment Session"}
                    ok={data.user.authMode === "supabase"}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </main>

      <ProjectEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        project={editingProject}
        industries={data?.industries || []}
        onSaved={loadData}
      />
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">{label}</span>
          {icon}
        </div>
        <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

function StatusRow({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center gap-1.5 font-medium text-slate-700">
        <ShieldCheck className={`h-3.5 w-3.5 ${ok ? "text-emerald-600" : "text-amber-500"}`} />
        {label}
      </div>
      <p className="mt-1 break-all text-[11px] text-slate-500">{value}</p>
    </div>
  );
}
