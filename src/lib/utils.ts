import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function ensureHttpUrl(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^www\./i.test(trimmed) || /^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return "";
}

export function isValidHttpUrl(raw: string): boolean {
  const candidate = ensureHttpUrl(raw);
  if (!candidate) return false;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getDisplayDomain(raw: string): string {
  const candidate = ensureHttpUrl(raw);
  if (!candidate) return "";
  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.replace(/^www\./i, "");
    const path = parsed.pathname.replace(/\/+$/, "");
    return path && path !== "/" ? `${host}${path}` : host;
  } catch {
    return raw;
  }
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = (input || "").trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

export function extractSheetGid(input: string): string | null {
  const match = (input || "").match(/[?&#]gid=(\d+)/);
  return match ? match[1] : null;
}

export function truncateWords(text: string, maxWords: number): string {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return words.join(" ");
  return `${words.slice(0, maxWords).join(" ")}…`;
}

export function countWords(text: string): number {
  return (text || "").trim().split(/\s+/).filter(Boolean).length;
}

export function decodeHtmlEntities(input: string): string {
  return (input || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

export function formatRelativeDate(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function isWorkingStatus(status: string): boolean {
  const s = (status || "").toLowerCase();
  return (
    s.includes("working") ||
    s.includes("live") ||
    s.includes("active") ||
    s.includes("ready") ||
    s.includes("demo") ||
    s.includes("completed")
  );
}

export function getStatusTone(status: string): "emerald" | "amber" | "slate" | "blue" | "red" {
  const s = (status || "").toLowerCase();
  if (s.includes("broken") || s.includes("offline") || s.includes("deprecated")) return "red";
  if (s.includes("working") || s.includes("live") || s.includes("active") || s.includes("completed")) return "emerald";
  if (s.includes("progress") || s.includes("beta") || s.includes("draft") || s.includes("testing")) return "amber";
  if (s.includes("planned") || s.includes("concept")) return "blue";
  return "slate";
}

export function getDefaultGoogleSheetUrl(): string {
  return (
    process.env.INITIAL_GOOGLE_SHEET_URL ||
    "https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing"
  );
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function getSafeErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err || "An unexpected error occurred");
}
