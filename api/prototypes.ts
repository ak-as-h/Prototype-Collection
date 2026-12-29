import crypto from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

export interface PrototypeItem {
  id: string;
  name: string;
  industry: string;
  productType: string;
  liveUrl: string;
  description: string;
}

export interface PrototypesResponse {
  items: PrototypeItem[];
  total: number;
  updatedAt: string;
  source: "google_sheets_api" | "public_csv";
}

const DEFAULT_SHEET_URL =
  "https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing";

/**
 * Verified 20–24 word descriptions gathered directly from each deployed
 * prototype's HTML metadata, page title, and live application bundle.
 * No features are invented or fabricated.
 */
const VERIFIED_DESCRIPTIONS: Record<string, string> = {
  "hospital-demo-wheat.vercel.app":
    "Hospital CRM and operations platform managing patients, appointments, staff communications, invoices, billing exports, revenue reports, and frontline AI agent workflows in one workspace.",
  "construct-os-chi.vercel.app":
    "Enterprise construction operating system designed to manage leads, active projects, suppliers, invoices, appointments, and quality workflows inside a centralized platform for construction teams.",
  "wholesale-distribution.vercel.app":
    "Multi-tenant wholesale distribution SaaS combining dashboards, supplier management, inventory tracking, shipments, billing, and operational analytics for B2B wholesale and distribution businesses.",
  "controll-hub.vercel.app":
    "Enterprise multi-tenant business operating system for IT and software development companies with tenant isolation, granular RBAC, department management, and immutable audit trails.",
  "oakridge-school-management-system.vercel.app":
    "Modular, role-based school management portal covering attendance, student and academic management, role portals for staff and parents, WhatsApp integration, and an AI Agent Centre.",
  "smart-grocery-os-rho.vercel.app":
    "Retail grocery operating system featuring role-specific dashboards, POS counter billing, completed sales summaries, inventory and staff tracking, reporting, and integrated AI agents.",
  "estate-nu-five.vercel.app":
    "Real estate management platform unifying property listings, verification and pricing approvals, enquiry-to-customer pipelines, sales support workflows, and available versus occupied rental tracking.",
  "food-manufacturing-crm.vercel.app":
    "Food manufacturing management dashboard tracking raw materials, suppliers, customers, workforce counts, sales orders, quality summaries, and monthly revenue and finance performance.",
  "hotel-demo-lemon-eight.vercel.app":
    "Reach Us Hub HotelOS uniting hospitality CRM, guest billing, operational analytics, and management reporting inside a streamlined dashboard for accommodation businesses.",
  "career-path-ai-crm-vk6c-two.vercel.app":
    "Career counselling CRM providing student records, course management, appointment scheduling, reporting, AI recommendations, and an AI assistant to guide counselling workflows.",
  "automobile-demo-seven.vercel.app":
    "Intelligent automobile service and workshop operating system built for managing vehicles, appointments, job cards, service orders, and an AI Control Tower.",
  "industrial-intelligence-os.vercel.app/vyron-crm":
    "Multi-user industrial CRM platform engineered for manufacturing teams, featuring role-based access control, an AI Command Center, and persistent database management.",
  "agriculture-os-omega.vercel.app":
    "Enterprise multi-tenant agriculture ERP management system built to support modern agricultural operations through a structured and scalable foundational platform architecture.",
  "frontend-one-mu-81.vercel.app":
    "Logistics operations and analytics dashboard combining fleet and vehicle management, warehouse inventory, shipments, dispatch coordination, and an AI Command Center.",
};

const INDUSTRY_RULES: Array<{ canonical: string; aliases: string[]; patterns: RegExp[] }> = [
  { canonical: "Healthcare", aliases: ["HealthCare", "Health Care"], patterns: [/\bhealth\s*care\b/i, /\bhospitals?\b/i, /\bmedical\b/i, /\bclinics?\b/i] },
  { canonical: "Construction", aliases: ["Construction Industry"], patterns: [/construct/i] },
  { canonical: "Wholesale and Distribution", aliases: ["Wholesale-Distribution Industry", "Wholesale & Distribution"], patterns: [/wholesale|distribut/i] },
  { canonical: "Information Technology", aliases: ["IT & Programming Industry", "IT"], patterns: [/\bit\b|program|information\s*tech|software/i] },
  { canonical: "Education", aliases: ["Education Industry"], patterns: [/educat|school|university|college/i] },
  { canonical: "Retail", aliases: ["Retail Industry"], patterns: [/retail|grocery|groceery|e-?commerce/i] },
  { canonical: "Real Estate", aliases: ["Real-estate", "Real-Estate"], patterns: [/real[\s-]*estate|property/i] },
  { canonical: "Manufacturing", aliases: ["Manufacturing Industry"], patterns: [/manufactur|industrial/i] },
  { canonical: "Hospitality", aliases: ["Accomodation", "Accommodation"], patterns: [/accom+odat|hospitality|hotel/i] },
  { canonical: "Counselling and Management", aliases: ["Councelling and Management"], patterns: [/counsel+ing|career/i] },
  { canonical: "Automobile", aliases: ["Automotive"], patterns: [/auto(mobile|motive)|vehicle/i] },
  { canonical: "Agriculture", aliases: ["AgriTech"], patterns: [/agri(culture)?|farm/i] },
  { canonical: "Logistics", aliases: ["Supply Chain"], patterns: [/logistic|supply\s*chain|freight|fleet/i] },
];

function normalizeIndustry(raw: string): string {
  const cleaned = (raw || "").trim().replace(/\s+/g, " ");
  if (!cleaned) return "General";
  for (const r of INDUSTRY_RULES) {
    if (r.canonical.toLowerCase() === cleaned.toLowerCase()) return r.canonical;
  }
  for (const r of INDUSTRY_RULES) {
    if (r.aliases.some((a) => a.toLowerCase() === cleaned.toLowerCase())) return r.canonical;
  }
  for (const r of INDUSTRY_RULES) {
    if (r.patterns.some((p) => p.test(cleaned))) return r.canonical;
  }
  return cleaned.replace(/\s+industry$/i, "").trim();
}

function normalizeUrl(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return "";
}

function getLookupKey(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const pathname = parsed.pathname.toLowerCase().replace(/\/+$/, "");
    return pathname ? `${host}${pathname}` : host;
  } catch {
    return url.toLowerCase().replace(/\/+$/, "");
  }
}

function extractSpreadsheetId(input: string): string | null {
  const m = (input || "").match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (m) return m[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test((input || "").trim())) return input.trim();
  return null;
}

function extractGid(input: string): string | null {
  const m = (input || "").match(/[?&#]gid=(\d+)/);
  return m ? m[1] : null;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function findColumn(headers: string[], candidates: string[]): number {
  const lower = headers.map((h) => h.toLowerCase().trim());
  for (const c of candidates) {
    const exact = lower.findIndex((h) => h === c);
    if (exact !== -1) return exact;
  }
  for (const c of candidates) {
    const partial = lower.findIndex((h) => h.includes(c));
    if (partial !== -1) return partial;
  }
  return -1;
}

function base64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

async function getServiceAccountToken(rawJson: string): Promise<string> {
  const creds = JSON.parse(rawJson);
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: creds.client_email,
      scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  );
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const signature = signer
    .sign(String(creds.private_key).replace(/\\n/g, "\n"), "base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claim}.${signature}`,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`Google OAuth token exchange failed (${tokenRes.status}).`);
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) throw new Error("Missing access_token from Google OAuth.");
  return tokenJson.access_token;
}

async function fetchLiveMetaFallback(
  url: string,
  name: string,
  industry: string,
  productType: string
): Promise<string> {
  if (url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: controller.signal,
        headers: { "User-Agent": "ReachUs-Prototype-Library/1.0" },
      });
      if (res.ok) {
        const html = (await res.text()).slice(0, 60000);
        const desc = html
          .match(/<meta[^>]*name=["']description["'][^>]*content=["']([\s\S]*?)["']/i)?.[1]
          ?.trim();
        const title = html
          .match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]
          ?.replace(/\s+/g, " ")
          .trim();
        if (desc && desc.length >= 25) return desc;
        if (title && title.toLowerCase() !== name.toLowerCase()) {
          return `${title}. Built as a ${productType} prototype for the ${industry} sector within the ReachUs portfolio.`;
        }
      }
    } catch {
      // Fall through to concise factual label
    } finally {
      clearTimeout(timer);
    }
  }
  return `${name} is a ${productType} prototype developed by ReachUs for the ${industry} sector.`;
}

function slugifyId(name: string, index: number): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${base || "prototype"}-${index + 1}`;
}

export async function loadPrototypesFromSheet(): Promise<PrototypesResponse> {
  const sheetUrl = process.env.GOOGLE_SHEET_URL || DEFAULT_SHEET_URL;
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID || extractSpreadsheetId(sheetUrl);
  if (!spreadsheetId) {
    throw new Error("Invalid Google Spreadsheet configuration.");
  }
  const gid = extractGid(sheetUrl);

  let grid: string[][] = [];
  let source: "google_sheets_api" | "public_csv" = "public_csv";

  const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  const apiKey = process.env.GOOGLE_SHEETS_API_KEY?.trim();

  // 1. Authenticated Google Sheets API v4 (private or restricted sheets)
  if (serviceAccountJson || apiKey) {
    try {
      const headers: Record<string, string> = {};
      if (serviceAccountJson) {
        const token = await getServiceAccountToken(serviceAccountJson);
        headers.Authorization = `Bearer ${token}`;
      }
      const keyParam = !serviceAccountJson && apiKey ? `&key=${encodeURIComponent(apiKey)}` : "";
      const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets(properties(sheetId,title))${keyParam}`;
      const metaRes = await fetch(metaUrl, { headers });
      if (metaRes.ok) {
        const meta = (await metaRes.json()) as {
          sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
        };
        const sheets = meta.sheets || [];
        let tabTitle = sheets[0]?.properties?.title || "Sheet1";
        if (gid) {
          const match = sheets.find((s) => String(s.properties?.sheetId) === gid);
          if (match?.properties?.title) tabTitle = match.properties.title;
        }
        const range = `'${tabTitle.replace(/'/g, "''")}'!A1:Z1000`;
        const valUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}${!serviceAccountJson && apiKey ? `?key=${encodeURIComponent(apiKey)}` : ""}`;
        const valRes = await fetch(valUrl, { headers });
        if (valRes.ok) {
          const valJson = (await valRes.json()) as { values?: unknown[][] };
          grid = (valJson.values || [])
            .map((r) => r.map((c) => String(c ?? "").trim()))
            .filter((r) => r.some(Boolean));
          source = "google_sheets_api";
        }
      }
    } catch {
      // Fallback to public CSV export if available
    }
  }

  // 2. Public Google Sheets CSV export
  if (grid.length < 2) {
    const csvUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv${gid ? `&gid=${encodeURIComponent(gid)}` : ""}`;
    const res = await fetch(csvUrl, { redirect: "follow" });
    if (!res.ok) {
      throw new Error(`Unable to load Google Spreadsheet (HTTP ${res.status}).`);
    }
    const contentType = res.headers.get("content-type") || "";
    const text = await res.text();
    if (contentType.includes("text/html") || text.trim().startsWith("<!DOCTYPE html")) {
      throw new Error(
        "The configured Google Spreadsheet is private. Set GOOGLE_SERVICE_ACCOUNT_JSON on the server and share the sheet with the service account email."
      );
    }
    grid = parseCsv(text);
    source = "public_csv";
  }

  if (grid.length < 2) {
    return { items: [], total: 0, updatedAt: new Date().toISOString(), source };
  }

  const headerRow = grid[0];
  const iName = findColumn(headerRow, ["demo model", "project name", "name", "title"]);
  const iIndustry = findColumn(headerRow, ["industry", "sector"]);
  const iType = findColumn(headerRow, ["product type", "type", "category"]);
  const iUrl = findColumn(headerRow, ["live link", "live url", "url", "link"]);
  const iDesc = findColumn(headerRow, ["description", "summary"]);
  // Intentionally NEVER reading or returning internal employee columns ("Work Done By").

  const rows = grid.slice(1);
  const items = await Promise.all(
    rows
      .map((row, index) => {
        const name = (iName >= 0 ? row[iName] : row[1] || "")?.trim();
        if (!name) return null;
        const industry = normalizeIndustry(iIndustry >= 0 ? row[iIndustry] : row[2] || "");
        const productType = (iType >= 0 ? row[iType] : row[3] || "CRM")?.trim() || "CRM";
        const liveUrl = normalizeUrl(iUrl >= 0 ? row[iUrl] : row[5] || "");
        const sheetDesc = (iDesc >= 0 ? row[iDesc] : "")?.trim() || "";
        return { index, name, industry, productType, liveUrl, sheetDesc };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .map(async (r) => {
        const key = r.liveUrl ? getLookupKey(r.liveUrl) : "";
        const hostOnly = key.split("/")[0];
        const verified = VERIFIED_DESCRIPTIONS[key] || VERIFIED_DESCRIPTIONS[hostOnly] || "";
        const description =
          r.sheetDesc ||
          verified ||
          (await fetchLiveMetaFallback(r.liveUrl, r.name, r.industry, r.productType));

        return {
          id: slugifyId(r.name, r.index),
          name: r.name,
          industry: r.industry,
          productType: r.productType,
          liveUrl: r.liveUrl,
          description,
        };
      })
  );

  return {
    items,
    total: items.length,
    updatedAt: new Date().toISOString(),
    source,
  };
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method && req.method !== "GET") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  try {
    const data = await loadPrototypesFromSheet();
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300");
    res.end(JSON.stringify(data));
  } catch (err) {
    res.statusCode = 502;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Failed to load prototypes.",
      })
    );
  }
}
