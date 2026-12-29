"use client";

import { useState } from "react";
import { ExternalLink, MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ensureHttpUrl } from "@/lib/utils";
import { EnquiryModal } from "./enquiry-modal";

interface ProjectDetailActionsProps {
  projectId: string;
  projectName: string;
  industryName: string;
  liveUrl: string;
  hideDemoButton?: boolean;
  fullWidthEnquiry?: boolean;
}

export function ProjectDetailActions({
  projectId,
  projectName,
  industryName,
  liveUrl,
  hideDemoButton = false,
  fullWidthEnquiry = false,
}: ProjectDetailActionsProps) {
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const href = ensureHttpUrl(liveUrl);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {!hideDemoButton ? (
          href ? (
            <Button asChild variant="primary" size="lg">
              <a href={href} target="_blank" rel="noopener noreferrer">
                View Live Demo
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          ) : (
            <Button variant="outline" size="lg" disabled>
              Demo Link Unavailable
            </Button>
          )
        ) : null}

        <Button
          variant={hideDemoButton ? "primary" : "outline"}
          size="lg"
          className={fullWidthEnquiry ? "w-full" : undefined}
          onClick={() => setEnquiryOpen(true)}
        >
          <MessageSquarePlus className="h-4 w-4" />
          Request a Similar Solution
        </Button>
      </div>

      <EnquiryModal
        open={enquiryOpen}
        onOpenChange={setEnquiryOpen}
        defaultProjectId={projectId}
        defaultProjectName={projectName}
        defaultIndustry={industryName}
      />
    </>
  );
}
