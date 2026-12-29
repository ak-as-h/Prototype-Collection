"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface EnquiryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultProjectId?: string | null;
  defaultProjectName?: string;
  defaultIndustry?: string;
}

export function EnquiryModal({
  open,
  onOpenChange,
  defaultProjectId = null,
  defaultProjectName = "",
  defaultIndustry = "",
}: EnquiryModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {defaultProjectName ? "Request a Similar Solution" : "Request a Custom Solution"}
          </DialogTitle>
          <DialogDescription>
            Tell us about your business goals. Our team will review your requirements and schedule a tailored walkthrough.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <EnquiryForm
            key={`${defaultProjectId ?? "general"}-${defaultProjectName}-${defaultIndustry}`}
            defaultProjectId={defaultProjectId}
            defaultProjectName={defaultProjectName}
            defaultIndustry={defaultIndustry}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function EnquiryForm({
  defaultProjectId,
  defaultProjectName,
  defaultIndustry,
  onClose,
}: {
  defaultProjectId: string | null;
  defaultProjectName: string;
  defaultIndustry: string;
  onClose: () => void;
}) {
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [interestedProject, setInterestedProject] = useState(defaultProjectName);
  const [industry, setIndustry] = useState(defaultIndustry);
  const [requirements, setRequirements] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (requirements.trim().length < 10) {
      setError("Please share at least a brief summary of your requirements (10+ characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          companyName,
          email,
          phone,
          projectId: defaultProjectId,
          interestedProject,
          industry,
          requirements,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit your enquiry right now.");
        return;
      }
      setSubmitted(true);
      setFullName("");
      setCompanyName("");
      setEmail("");
      setPhone("");
      setRequirements("");
      toast.success("Enquiry submitted successfully.");
    } catch {
      setError("Network error while submitting enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50/70 px-6 py-10 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h4 className="mt-4 text-base font-semibold text-slate-900">Enquiry Received</h4>
        <p className="mt-1.5 max-w-sm text-sm text-slate-600">
          Thank you for reaching out to ReachUs. Our solutions team has logged your request
          {interestedProject ? ` regarding ${interestedProject}` : ""} and will follow up shortly.
        </p>
        <Button type="button" variant="default" className="mt-6" onClick={onClose}>
          Return to Showcase
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="enq-name">Full Name *</Label>
          <Input
            id="enq-name"
            required
            placeholder="Alex Morgan"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="enq-company">Company Name</Label>
          <Input
            id="enq-company"
            placeholder="Acme Operations Ltd."
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="enq-email">Email Address *</Label>
          <Input
            id="enq-email"
            type="email"
            required
            placeholder="alex@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="enq-phone">Phone Number</Label>
          <Input
            id="enq-phone"
            type="tel"
            placeholder="+1 (555) 000-0000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="enq-project">Interested Project</Label>
          <Input
            id="enq-project"
            placeholder="e.g. Medicore AI"
            value={interestedProject}
            onChange={(e) => setInterestedProject(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="enq-industry">Industry</Label>
          <Input
            id="enq-industry"
            placeholder="e.g. Healthcare"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="enq-req">Business Requirements *</Label>
        <Textarea
          id="enq-req"
          required
          rows={4}
          placeholder="Describe the workflow, automation goals, or features you are looking to build..."
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="animate-spin" />
              Submitting…
            </>
          ) : (
            <>
              <Send />
              Submit Enquiry
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
