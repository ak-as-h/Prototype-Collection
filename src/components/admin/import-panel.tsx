"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  FileUp,
  Globe,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ImportPreviewRow, SourceType } from "@/lib/types";

interface ImportPanelProps {
  defaultSheetUrl: string;
  googleAuth: {
    serviceAccountConfigured: boolean;
    serviceAccountEmail: string | null;
    apiKeyConfigured: boolean;
  };
  onImported: () => void;
}

export function ImportPanel({
  defaultSheetUrl,
  googleAuth,
  onImported,
}: ImportPanelProps) {
  const [sheetUrl, setSheetUrl] = useState(defaultSheetUrl);
  const [oauthToken, setOauthToken] = useState("");
  const [range, setRange] = useState("");
  const [parsing, setParsing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [sourceMeta, setSourceMeta] = useState<{
    sourceType: SourceType;
    sourceName: string;
    sourceRef: string;
    authMethod?: string;
  } | null>(null);
  const [rows, setRows] = useState<ImportPreviewRow[]>([]);
  const [updateExisting, setUpdateExisting] = useState(true);
  const [enrichLiveSites, setEnrichLiveSites] = useState(true);
  const [error, setError] = useState("");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setParsing(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/import/parse-file", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to parse document.");
        return;
      }
      setSourceMeta({
        sourceType: data.sourceType,
        sourceName: data.sourceName,
        sourceRef: file.name,
      });
      setRows(data.previewRows || []);
      toast.success(
        `Extracted ${data.totalExtracted} project(s) (${data.duplicateCount} matching existing records). Review before importing.`
      );
    } catch {
      setError("Network error while parsing document.");
    } finally {
      setParsing(false);
      e.target.value = "";
    }
  }

  async function handleFetchGoogleSheet(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setParsing(true);
    try {
      const res = await fetch("/api/admin/import/google-sheet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetUrl: sheetUrl.trim(),
          oauthAccessToken: oauthToken.trim() || undefined,
          range: range.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to fetch Google Sheet.");
        return;
      }
      setSourceMeta({
        sourceType: "google_sheet",
        sourceName: data.sourceName,
        sourceRef: data.sheetUrl,
        authMethod: data.authMethod,
      });
      setRows(data.previewRows || []);
      toast.success(
        `Loaded ${data.totalExtracted} row(s) via ${data.authMethod.replace("_", " ")}. Review & edit before importing.`
      );
    } catch {
      setError("Network error while fetching Google Sheet.");
    } finally {
      setParsing(false);
    }
  }

  function updateRow(tempId: string, patch: Partial<ImportPreviewRow>) {
    setRows((prev) => prev.map((r) => (r.tempId === tempId ? { ...r, ...patch } : r)));
  }

  function removeRow(tempId: string) {
    setRows((prev) => prev.filter((r) => r.tempId !== tempId));
  }

  async function handleCommitImport() {
    const selected = rows.filter((r) => r.selected && r.name.trim());
    if (selected.length === 0 || !sourceMeta) {
      toast.error("Select at least one valid project row to import.");
      return;
    }
    setCommitting(true);
    setError("");
    try {
      const res = await fetch("/api/admin/import/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceType: sourceMeta.sourceType,
          sourceName: sourceMeta.sourceName,
          sourceRef: sourceMeta.sourceRef,
          updateExisting,
          enrichLiveSites,
          rows: selected,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Import failed.");
        return;
      }
      toast.success(data.message || "Import completed.");
      setRows([]);
      setSourceMeta(null);
      setOauthToken("");
      onImported();
    } catch {
      setError("Network error while committing import.");
    } finally {
      setCommitting(false);
    }
  }

  const selectedCount = rows.filter((r) => r.selected).length;
  const dupCount = rows.filter((r) => Boolean(r.duplicateMatch)).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* File Upload */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileUp className="h-4 w-4 text-blue-700" />
              Upload Project Document
            </CardTitle>
            <CardDescription>
              Supports Excel (.xlsx, .xls), CSV (.csv), Word (.docx), and PDF (.pdf). Extracted records open in an editable preview before importing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/30">
              {parsing ? (
                <Loader2 className="h-8 w-8 animate-spin text-blue-700" />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-600 shadow-2xs">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
              )}
              <span className="mt-3 text-sm font-medium text-slate-800">
                {parsing ? "Extracting project records…" : "Click to select a file"}
              </span>
              <span className="mt-1 text-xs text-slate-500">
                .xlsx, .xls, .csv, .docx, or .pdf (max 15 MB)
              </span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.docx,.pdf"
                className="sr-only"
                disabled={parsing}
                onChange={handleFileChange}
              />
            </label>
          </CardContent>
        </Card>

        {/* Google Sheets Import */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Globe className="h-4 w-4 text-emerald-600" />
              Import from Google Sheets
            </CardTitle>
            <CardDescription>
              Works with shared sheets automatically and private sheets via Service Account or one-time OAuth token.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleFetchGoogleSheet} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="gs-url">Google Sheets URL *</Label>
                <Input
                  id="gs-url"
                  required
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="gs-range">Optional Range (Private API)</Label>
                  <Input
                    id="gs-range"
                    value={range}
                    onChange={(e) => setRange(e.target.value)}
                    placeholder="e.g. Sheet1!A1:G100"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="gs-token">OAuth Access Token (Optional)</Label>
                  <Input
                    id="gs-token"
                    type="password"
                    value={oauthToken}
                    onChange={(e) => setOauthToken(e.target.value)}
                    placeholder="For private sheets"
                    autoComplete="off"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck
                    className={`h-3.5 w-3.5 ${
                      googleAuth.serviceAccountConfigured ? "text-emerald-600" : "text-slate-400"
                    }`}
                  />
                  {googleAuth.serviceAccountConfigured ? (
                    <span>
                      Service account active:{" "}
                      <code className="font-mono text-[10px]">
                        {googleAuth.serviceAccountEmail}
                      </code>
                    </span>
                  ) : (
                    <span>Public CSV or OAuth token mode</span>
                  )}
                </div>

                <Button type="submit" variant="primary" size="sm" disabled={parsing}>
                  {parsing ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Fetching…
                    </>
                  ) : (
                    <>
                      <RefreshCw />
                      Preview Sheet
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Editable Preview Table before Commit */}
      {rows.length > 0 && sourceMeta ? (
        <Card className="border-blue-200">
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base">
                    Preview Extracted Projects ({rows.length})
                  </CardTitle>
                  <Badge variant="blue">{sourceMeta.sourceName}</Badge>
                  {dupCount > 0 ? (
                    <Badge variant="amber">
                      {dupCount} duplicate{dupCount === 1 ? "" : "s"} detected
                    </Badge>
                  ) : null}
                </div>
                <CardDescription className="mt-1">
                  Correct any missing or incorrectly extracted fields before committing to the portfolio.
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <Switch checked={updateExisting} onCheckedChange={setUpdateExisting} />
                  Update duplicates
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <Switch checked={enrichLiveSites} onCheckedChange={setEnrichLiveSites} />
                  Verify live URLs
                </label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setRows([]);
                    setSourceMeta(null);
                  }}
                >
                  Discard
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCommitImport}
                  disabled={committing || selectedCount === 0}
                >
                  {committing ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Importing…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 />
                      Import {selectedCount} Selected
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 w-10">
                    <input
                      type="checkbox"
                      aria-label="Select all preview rows"
                      checked={rows.every((r) => r.selected)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setRows((prev) => prev.map((r) => ({ ...r, selected: checked })));
                      }}
                    />
                  </th>
                  <th className="px-3 py-2.5 min-w-[100px]">Match</th>
                  <th className="px-3 py-2.5 min-w-[170px]">Project Name</th>
                  <th className="px-3 py-2.5 min-w-[160px]">Industry</th>
                  <th className="px-3 py-2.5 min-w-[90px]">Type</th>
                  <th className="px-3 py-2.5 min-w-[120px]">Status</th>
                  <th className="px-3 py-2.5 min-w-[200px]">Live URL</th>
                  <th className="px-3 py-2.5 min-w-[130px]">Work Done By</th>
                  <th className="px-3 py-2.5 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.tempId} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={row.selected}
                        aria-label={`Select ${row.name}`}
                        onChange={(e) => updateRow(row.tempId, { selected: e.target.checked })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      {row.duplicateMatch ? (
                        <Badge variant="amber" title={`Matched by ${row.duplicateMatch.reason}: ${row.duplicateMatch.projectName}`}>
                          {updateExisting ? "Update" : "Skip dup"}
                        </Badge>
                      ) : (
                        <Badge variant="emerald">New</Badge>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={row.name}
                        className="h-8 text-xs"
                        onChange={(e) => updateRow(row.tempId, { name: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={row.industryName}
                        className="h-8 text-xs"
                        onChange={(e) => updateRow(row.tempId, { industryName: e.target.value })}
                      />
                      {row.industryRaw && row.industryRaw !== row.industryName ? (
                        <span className="mt-0.5 block text-[10px] text-slate-400">
                          from: {row.industryRaw}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={row.productType}
                        className="h-8 text-xs"
                        onChange={(e) => updateRow(row.tempId, { productType: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={row.status}
                        className="h-8 text-xs"
                        onChange={(e) => updateRow(row.tempId, { status: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={row.liveUrl}
                        className="h-8 text-xs font-mono"
                        onChange={(e) => updateRow(row.tempId, { liveUrl: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={row.workDoneBy}
                        className="h-8 text-xs"
                        onChange={(e) => updateRow(row.tempId, { workDoneBy: e.target.value })}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Remove row"
                        onClick={() => removeRow(row.tempId)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-slate-400 hover:text-red-600" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
