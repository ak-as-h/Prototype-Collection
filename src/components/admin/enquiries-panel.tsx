"use client";

import { useMemo, useState } from "react";
import { Building2, Mail, Phone, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatRelativeDate } from "@/lib/utils";
import type { Enquiry, EnquiryStatus } from "@/lib/types";

interface EnquiriesPanelProps {
  enquiries: Enquiry[];
  onRefresh: () => void;
}

const STATUS_BADGE: Record<EnquiryStatus, "blue" | "amber" | "emerald" | "default"> = {
  new: "blue",
  contacted: "amber",
  qualified: "emerald",
  archived: "default",
};

export function EnquiriesPanel({ enquiries, onRefresh }: EnquiriesPanelProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.companyName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.interestedProject.toLowerCase().includes(q) ||
        e.industry.toLowerCase().includes(q) ||
        e.requirements.toLowerCase().includes(q)
      );
    });
  }, [enquiries, search, statusFilter]);

  async function updateStatus(id: string, status: EnquiryStatus) {
    try {
      const res = await fetch(`/api/admin/enquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        toast.error("Could not update enquiry status.");
        return;
      }
      toast.success(`Marked as ${status}.`);
      onRefresh();
    } catch {
      toast.error("Network error.");
    }
  }

  async function saveNotes(id: string) {
    const notes = noteDrafts[id] ?? "";
    try {
      const res = await fetch(`/api/admin/enquiries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminNotes: notes }),
      });
      if (!res.ok) {
        toast.error("Could not save notes.");
        return;
      }
      toast.success("Notes saved.");
      onRefresh();
    } catch {
      toast.error("Network error.");
    }
  }

  async function deleteEnq(id: string) {
    if (!confirm("Delete this customer enquiry permanently?")) return;
    try {
      const res = await fetch(`/api/admin/enquiries/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Could not delete enquiry.");
        return;
      }
      toast.success("Enquiry deleted.");
      onRefresh();
    } catch {
      toast.error("Network error.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Customer Enquiries</CardTitle>
            <CardDescription className="mt-1">
              Leads submitted from the public showcase and individual prototype pages.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search enquiries…"
                className="h-8 pl-8 text-xs"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="contacted">Contacted</SelectItem>
                <SelectItem value="qualified">Qualified</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
            No customer enquiries match your filters.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((enq) => (
              <div
                key={enq.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-semibold text-slate-900">{enq.fullName}</h4>
                      <Badge variant={STATUS_BADGE[enq.status]} className="capitalize">
                        {enq.status}
                      </Badge>
                      {enq.interestedProject ? (
                        <Badge variant="outline">{enq.interestedProject}</Badge>
                      ) : null}
                      {enq.industry ? (
                        <Badge variant="secondary">{enq.industry}</Badge>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      {enq.companyName ? (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          {enq.companyName}
                        </span>
                      ) : null}
                      <a
                        href={`mailto:${enq.email}`}
                        className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                      >
                        <Mail className="h-3 w-3" />
                        {enq.email}
                      </a>
                      {enq.phone ? (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {enq.phone}
                        </span>
                      ) : null}
                      <span>Submitted {formatRelativeDate(enq.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Select
                      value={enq.status}
                      onValueChange={(val) => updateStatus(enq.id, val as EnquiryStatus)}
                    >
                      <SelectTrigger className="h-8 w-32 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">New</SelectItem>
                        <SelectItem value="contacted">Contacted</SelectItem>
                        <SelectItem value="qualified">Qualified</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Delete enquiry"
                      onClick={() => deleteEnq(enq.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    </Button>
                  </div>
                </div>

                <p className="mt-3 rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-700 border border-slate-100">
                  {enq.requirements}
                </p>

                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <Textarea
                      rows={1}
                      placeholder="Add internal follow-up note…"
                      className="min-h-[36px] text-xs"
                      value={noteDrafts[enq.id] ?? enq.adminNotes}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => saveNotes(enq.id)}
                  >
                    Save Note
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
