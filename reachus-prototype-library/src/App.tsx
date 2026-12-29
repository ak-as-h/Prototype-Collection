import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { ReachUsMark } from "./components/ReachUsMark";
import { PrototypeCard } from "./components/PrototypeCard";
import type { PrototypeItem, PrototypesResponse } from "./types";

function CardSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-lg border border-slate-200 bg-white p-5 animate-pulse">
      <div className="flex items-start gap-3">
        <div className="h-9 w-9 shrink-0 rounded-md bg-slate-200/70" />
        <div className="flex-1 space-y-2 pt-0.5">
          <div className="h-4 w-2/3 rounded bg-slate-200/70" />
          <div className="h-3 w-1/3 rounded bg-slate-100" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="h-3 w-3/4 rounded bg-slate-100" />
      </div>
      <div className="mt-auto pt-5 space-y-2.5">
        <div className="h-7 w-full rounded bg-slate-100" />
        <div className="h-9 w-full rounded-md bg-slate-200/70" />
      </div>
    </div>
  );
}

export function App() {
  const [items, setItems] = useState<PrototypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/prototypes", { cache: "no-store" });
        const data = (await res.json()) as PrototypesResponse & { error?: string };
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Unable to load prototypes from Google Sheets.");
          return;
        }
        setItems(Array.isArray(data.items) ? data.items : []);
      } catch {
        if (active) {
          setError("Could not connect to the prototype data service.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <ReachUsMark />
          <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
          <span className="text-sm font-medium text-slate-600">
            Prototype Library
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Our Prototypes
            </h1>
            {!loading && !error ? (
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                {items.length}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            A collection of software prototypes developed across various industries.
          </p>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <CardSkeleton key={idx} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
            No prototypes are currently available in the spreadsheet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <PrototypeCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
