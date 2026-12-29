import Link from "next/link";
import { ReachUsLogo } from "@/components/brand/reachus-logo";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-sm space-y-3">
            <ReachUsLogo size="sm" />
            <p className="text-xs leading-relaxed text-slate-500">
              Custom software engineering and business automation prototypes crafted across industries to accelerate digital transformation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <Link href="/#solutions" className="hover:text-slate-900">
              Explore Solutions
            </Link>
            <Link href="/#industries" className="hover:text-slate-900">
              Industries
            </Link>
            <Link href="/#metrics" className="hover:text-slate-900">
              Portfolio Summary
            </Link>
          </div>
        </div>
        <div className="mt-8 border-t border-slate-100 pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-[11px] text-slate-400">
          <p>© {new Date().getFullYear()} ReachUs. All rights reserved.</p>
          <p>Interactive prototype portfolio — live demonstrations powered by ReachUs.</p>
        </div>
      </div>
    </footer>
  );
}
