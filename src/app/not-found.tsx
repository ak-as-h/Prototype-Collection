import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/showcase/site-header";
import { SiteFooter } from "@/components/showcase/site-footer";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-20">
        <div className="max-w-md text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <SearchX className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
            Page not found
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            The prototype or page you are looking for does not exist or may have been unpublished.
          </p>
          <Button asChild variant="primary" className="mt-6">
            <Link href="/">
              <ArrowLeft />
              Return to Showcase
            </Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
