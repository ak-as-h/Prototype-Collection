"use client";

import { useState } from "react";
import { ImagePlus, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import type { Industry, ProjectAdmin } from "@/lib/types";

interface ProjectEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: ProjectAdmin | null;
  industries: Industry[];
  onSaved: () => void;
}

export function ProjectEditorDialog({
  open,
  onOpenChange,
  project,
  industries,
  onSaved,
}: ProjectEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{project ? `Edit ${project.name}` : "Add New Project"}</DialogTitle>
          <DialogDescription>
            Update public showcase information, thumbnails, verification flags, and internal team metadata.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <ProjectEditorForm
            key={project?.id ?? "new-project"}
            project={project}
            industries={industries}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ProjectEditorForm({
  project,
  industries,
  onClose,
  onSaved,
}: {
  project: ProjectAdmin | null;
  industries: Industry[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = Boolean(project);
  const [name, setName] = useState(project?.name ?? "");
  const [industryName, setIndustryName] = useState(
    project?.industryName ?? industries[0]?.name ?? "Information Technology"
  );
  const [productType, setProductType] = useState(project?.productType ?? "CRM");
  const [status, setStatus] = useState(project?.status ?? "Working Demo");
  const [liveUrl, setLiveUrl] = useState(project?.liveUrl ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(project?.thumbnailUrl ?? "");
  const [thumbnailStoragePath, setThumbnailStoragePath] = useState(
    project?.thumbnailStoragePath ?? ""
  );
  const [shortDescription, setShortDescription] = useState(project?.shortDescription ?? "");
  const [overview, setOverview] = useState(project?.overview ?? "");
  const [businessProblemsText, setBusinessProblemsText] = useState(
    (project?.businessProblems ?? []).join("\n")
  );
  const [keyFunctionalitiesText, setKeyFunctionalitiesText] = useState(
    (project?.keyFunctionalities ?? []).join("\n")
  );
  const [businessBenefitsText, setBusinessBenefitsText] = useState(
    (project?.businessBenefits ?? []).join("\n")
  );
  const [workDoneBy, setWorkDoneBy] = useState(project?.workDoneBy ?? "");
  const [internalNotes, setInternalNotes] = useState(project?.internalNotes ?? "");
  const [published, setPublished] = useState(project?.published ?? true);
  const [isDescriptionDraft, setIsDescriptionDraft] = useState(
    project?.isDescriptionDraft ?? false
  );
  const [isVerified, setIsVerified] = useState(project?.isVerified ?? true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleThumbnailUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/uploads", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Thumbnail upload failed.");
        return;
      }
      setThumbnailUrl(data.publicUrl);
      setThumbnailStoragePath(data.storagePath || "");
      toast.success("Thumbnail uploaded.");
    } catch {
      toast.error("Network error while uploading thumbnail.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function toLines(text: string): string[] {
    return text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !industryName.trim()) {
      toast.error("Project name and industry are required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        industryName: industryName.trim(),
        productType: productType.trim() || "CRM",
        status: status.trim() || "Working Demo",
        liveUrl: liveUrl.trim(),
        thumbnailUrl: thumbnailUrl.trim(),
        thumbnailStoragePath: thumbnailStoragePath.trim(),
        shortDescription: shortDescription.trim(),
        overview: overview.trim() || shortDescription.trim(),
        businessProblems: toLines(businessProblemsText),
        keyFunctionalities: toLines(keyFunctionalitiesText),
        businessBenefits: toLines(businessBenefitsText),
        workDoneBy: workDoneBy.trim(),
        internalNotes: internalNotes.trim(),
        published,
        isDescriptionDraft,
        isVerified,
      };
      const res = await fetch(
        isEdit && project ? `/api/admin/projects/${project.id}` : "/api/admin/projects",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to save project.");
        return;
      }
      toast.success(isEdit ? "Project updated." : "Project added.");
      onClose();
      onSaved();
    } catch {
      toast.error("Network error while saving project.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pe-name">Project Name *</Label>
          <Input
            id="pe-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Medicore AI"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pe-industry">Industry *</Label>
          <Input
            id="pe-industry"
            list="reachus-industry-list"
            required
            value={industryName}
            onChange={(e) => setIndustryName(e.target.value)}
            placeholder="e.g. Healthcare"
          />
          <datalist id="reachus-industry-list">
            {industries.map((i) => (
              <option key={i.id} value={i.name} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="pe-type">Product Type</Label>
          <Input
            id="pe-type"
            value={productType}
            onChange={(e) => setProductType(e.target.value)}
            placeholder="CRM / ERP / SaaS"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pe-status">Status</Label>
          <Input
            id="pe-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            placeholder="Working Demo"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pe-owner">Work Done By (Internal)</Label>
          <Input
            id="pe-owner"
            value={workDoneBy}
            onChange={(e) => setWorkDoneBy(e.target.value)}
            placeholder="Developer name"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pe-url">Live Project URL</Label>
        <Input
          id="pe-url"
          type="url"
          value={liveUrl}
          onChange={(e) => setLiveUrl(e.target.value)}
          placeholder="https://example.vercel.app/"
        />
      </div>

      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
        <Label>Project Thumbnail</Label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
            placeholder="Paste image URL or upload below (leave blank for auto preview)"
            className="flex-1 bg-white"
          />
          <div className="flex items-center gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap">
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" />
              )}
              Upload
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                className="sr-only"
                onChange={handleThumbnailUpload}
                disabled={uploading}
              />
            </label>
            {thumbnailUrl ? (
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Clear thumbnail"
                onClick={() => {
                  setThumbnailUrl("");
                  setThumbnailStoragePath("");
                }}
              >
                <Trash2 className="h-3.5 w-3.5 text-red-600" />
              </Button>
            ) : null}
          </div>
        </div>
        {thumbnailUrl ? (
          <div className="mt-2 h-24 w-40 overflow-hidden rounded-md border border-slate-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbnailUrl}
              alt="Thumbnail preview"
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pe-short">Short Description (~30–50 words)</Label>
        <Textarea
          id="pe-short"
          rows={3}
          value={shortDescription}
          onChange={(e) => setShortDescription(e.target.value)}
          placeholder="Concise, verified summary displayed on the showcase card..."
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pe-overview">Full Project Overview</Label>
        <Textarea
          id="pe-overview"
          rows={3}
          value={overview}
          onChange={(e) => setOverview(e.target.value)}
          placeholder="Detailed overview shown on the project details page..."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="pe-problems">Business Problems (1/line)</Label>
          <Textarea
            id="pe-problems"
            rows={3}
            value={businessProblemsText}
            onChange={(e) => setBusinessProblemsText(e.target.value)}
            placeholder="Verified problems..."
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pe-features">Key Functionalities (1/line)</Label>
          <Textarea
            id="pe-features"
            rows={3}
            value={keyFunctionalitiesText}
            onChange={(e) => setKeyFunctionalitiesText(e.target.value)}
            placeholder="Verified modules..."
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pe-benefits">Business Benefits (1/line)</Label>
          <Textarea
            id="pe-benefits"
            rows={3}
            value={businessBenefitsText}
            onChange={(e) => setBusinessBenefitsText(e.target.value)}
            placeholder="Expected outcomes..."
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pe-notes">Internal Notes (Admin-only)</Label>
        <Textarea
          id="pe-notes"
          rows={2}
          value={internalNotes}
          onChange={(e) => setInternalNotes(e.target.value)}
          placeholder="Never shown publicly..."
        />
      </div>

      <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-3">
        <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <span>Published</span>
          <Switch checked={published} onCheckedChange={setPublished} />
        </label>
        <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <span>Draft Description</span>
          <Switch
            checked={isDescriptionDraft}
            onCheckedChange={setIsDescriptionDraft}
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <span>Verified Info</span>
          <Switch checked={isVerified} onCheckedChange={setIsVerified} />
        </label>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="animate-spin" />
              Saving…
            </>
          ) : (
            <>
              <Save />
              {isEdit ? "Save Changes" : "Create Project"}
            </>
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}
