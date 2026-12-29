"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, MessageSquarePlus, X } from "lucide-react";
import { ReachUsLogo } from "@/components/brand/reachus-logo";
import { Button } from "@/components/ui/button";
import { EnquiryModal } from "./enquiry-modal";

export function SiteHeader() {
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <ReachUsLogo />

          <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
            <Link
              href="/#solutions"
              className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
            >
              Solutions
            </Link>
            <Link
              href="/#industries"
              className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
            >
              Industries
            </Link>
            <Link
              href="/#metrics"
              className="text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
            >
              Overview
            </Link>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <Button
              variant="primary"
              size="default"
              onClick={() => setEnquiryOpen(true)}
            >
              <MessageSquarePlus />
              Request a Solution
            </Button>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {mobileOpen ? (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col space-y-3">
              <Link
                href="/#solutions"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-slate-700 hover:text-slate-900"
              >
                Solutions
              </Link>
              <Link
                href="/#industries"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-slate-700 hover:text-slate-900"
              >
                Industries
              </Link>
              <Link
                href="/#metrics"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-slate-700 hover:text-slate-900"
              >
                Overview
              </Link>
              <Button
                variant="primary"
                className="mt-1 w-full"
                onClick={() => {
                  setMobileOpen(false);
                  setEnquiryOpen(true);
                }}
              >
                <MessageSquarePlus />
                Request a Solution
              </Button>
            </div>
          </div>
        ) : null}
      </header>

      <EnquiryModal open={enquiryOpen} onOpenChange={setEnquiryOpen} />
    </>
  );
}
