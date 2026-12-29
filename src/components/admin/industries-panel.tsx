"use client";

import { useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IndustryIcon } from "@/components/shared/industry-icon";
import type { Industry } from "@/lib/types";

interface IndustriesPanelProps {
  industries: Industry[];
  onRefresh: () => void;
}

export function IndustriesPanel({ industries, onRefresh }: IndustriesPanelProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Industry | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [aliasesText, setAliasesText] = useState("");
  const [saving, setSaving] = useState(false);

  function openNew() {
    setEditing(null);
    setName("");
    setDescription("");
    setAliasesText("");
    setDialogOpen(true);
  }

  function openEdit(ind: Industry) {
    setEditing(ind);
    setName(ind.name);
    setDescription(ind.description);
    setAliasesText((ind.aliases || []).join(", "));
    setDialogOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        aliases: aliasesText
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
        icon: editing?.icon || "Layers",
      };
      const res = await fetch(
        editing ? `/api/admin/industries/${editing.id}` : "/api/admin/industries",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to save industry.");
        return;
      }
      toast.success(editing ? "Industry updated." : "Industry created.");
      setDialogOpen(false);
      onRefresh();
    } catch {
      toast.error("Network error while saving industry.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(ind: Industry) {
    if (!confirm(`Delete "${ind.name}"? Associated projects will remain intact.`)) return;
    try {
      const res = await fetch(`/api/admin/industries/${ind.id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Failed to delete industry.");
        return;
      }
      toast.success(`Deleted "${ind.name}".`);
      onRefresh();
    } catch {
      toast.error("Network error while deleting industry.");
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle>Industry Categories</CardTitle>
          <CardDescription className="mt-1">
            Canonical industry names prevent duplicates when importing spreadsheets with spelling variations.
          </CardDescription>
        </div>
        <Button variant="primary" size="sm" onClick={openNew}>
          <Plus />
          Add Industry
        </Button>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {industries.map((ind) => (
            <div
              key={ind.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700">
                      <IndustryIcon industryName={ind.name} iconKey={ind.icon} className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">{ind.name}</h4>
                      <Badge variant="outline" className="mt-0.5 text-[10px]">
                        {ind.projectCount || 0} published
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon-sm" onClick={() => openEdit(ind)} aria-label={`Edit ${ind.name}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => handleDelete(ind)} aria-label={`Delete ${ind.name}`}>
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    </Button>
                  </div>
                </div>
                {ind.description ? (
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{ind.description}</p>
                ) : null}
              </div>
              {ind.aliases && ind.aliases.length > 0 ? (
                <p className="mt-3 text-[11px] text-slate-400">
                  Aliases: {ind.aliases.join(", ")}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.name}` : "Add Industry Category"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ind-name">Canonical Name *</Label>
              <Input
                id="ind-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Wholesale and Distribution"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ind-desc">Description</Label>
              <Textarea
                id="ind-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ind-aliases">Normalized Aliases (comma-separated)</Label>
              <Input
                id="ind-aliases"
                value={aliasesText}
                onChange={(e) => setAliasesText(e.target.value)}
                placeholder="HealthCare, Hospital, Medical"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? <Loader2 className="animate-spin" /> : null}
                Save Industry
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
