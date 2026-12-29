#!/usr/bin/env node
/**
 * Dynamically fetches the configured Google Spreadsheet and generates
 * supabase/seed.sql without hardcoding project rows in source control.
 *
 * Usage:
 *   node scripts/generate-supabase-seed.mjs
 *   node scripts/generate-supabase-seed.mjs "https://docs.google.com/spreadsheets/d/<ID>/edit"
 */

import fs from "node:fs";
import path from "node:path";

const DEFAULT_SHEET_URL =
  process.env.INITIAL_GOOGLE_SHEET_URL ||
  "https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing";

const inputUrl = process.argv[2] || DEFAULT_SHEET_URL;
const match = inputUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
if (!match) {
  console.error("Invalid Google Sheets URL:", inputUrl);
  process.exit(1);
}
const spreadsheetId = match[1];
const csvUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv`;

const INDUSTRY_MAP = [
  [/\bhealth\s*care\b|\bhospitals?\b|\bmedical\b|\bclinics?\b/i, "Healthcare"],
  [/construct/i, "Construction"],
  [/wholesale|distribut/i, "Wholesale and Distribution"],
  [/it\s*&?\s*program|information\s*tech|software/i, "Information Technology"],
  [/educat|school|university|college/i, "Education"],
  [/retail|grocery|groceery|ecommerce|e-commerce/i, "Retail"],
  [/real[\s-]*estate|property/i, "Real Estate"],
  [/manufactur|foodops|industrial/i, "Manufacturing"],
  [/accommodat|hospitality|hotel/i, "Hospitality"],
  [/counsel+ing|career/i, "Counselling and Management"],
  [/auto(mobile|motive)|vehicle/i, "Automobile"],
  [/agri(culture)?|farm/i, "Agriculture"],
  [/logistic|supply\s*chain|freight|fleet/i, "Logistics"],
];

function normalizeIndustry(raw) {
  const cleaned = String(raw || "").trim();
  if (!cleaned) return "Other";
  for (const [pattern, label] of INDUSTRY_MAP) {
    if (pattern.test(cleaned)) return label;
  }
  return cleaned.replace(/\s+industry$/i, "").trim();
}

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  try {
    const parsed = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    return `${parsed.hostname.toLowerCase()}${parsed.pathname.replace(/\/+$/, "").toLowerCase()}`;
  } catch {
    return raw.toLowerCase().replace(/\/+$/, "");
  }
}

function sqlStr(value) {
  return `'${String(value ?? "").replace(/'/g, "''")}'`;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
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
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}

const res = await fetch(csvUrl, { redirect: "follow" });
if (!res.ok) {
  console.error(`Failed to fetch spreadsheet (${res.status}). Ensure it is shared publicly or import via Admin Panel.`);
  process.exit(1);
}
const csv = await res.text();
const rows = parseCsv(csv);
if (rows.length < 2) {
  console.error("Spreadsheet returned no data rows.");
  process.exit(1);
}

const headers = rows[0].map((h) => h.toLowerCase());
const col = (names) => headers.findIndex((h) => names.some((n) => h.includes(n)));
const iSno = col(["s.no", "sno", "serial"]);
const iName = col(["demo model", "project name", "name", "title"]);
const iInd = col(["industry"]);
const iType = col(["product type", "type", "category"]);
const iStatus = col(["status"]);
const iUrl = col(["live link", "url", "link"]);
const iOwner = col(["work done by", "developer", "owner"]);

const industries = new Map();
const projects = [];

for (const r of rows.slice(1)) {
  const name = r[iName] || "";
  if (!name) continue;
  const rawIndustry = r[iInd] || "Other";
  const industry = normalizeIndustry(rawIndustry);
  const industrySlug = slugify(industry);
  if (!industries.has(industrySlug)) {
    industries.set(industrySlug, { name: industry, slug: industrySlug });
  }
  const slug = slugify(name);
  const liveUrl = r[iUrl] || "";
  const productType = r[iType] || "CRM";
  const status = r[iStatus] || "Working Demo";
  const sno = iSno >= 0 && r[iSno] ? Number.parseInt(r[iSno], 10) || null : null;
  const owner = iOwner >= 0 ? r[iOwner] || "" : "";

  projects.push({
    sno,
    name,
    slug,
    normalizedName: name.toLowerCase().trim().replace(/\s+/g, " "),
    industry,
    industrySlug,
    rawIndustry,
    productType,
    status,
    liveUrl,
    normalizedUrl: normalizeUrl(liveUrl),
    owner,
  });
}

const lines = [
  "-- Auto-generated from Google Spreadsheet by scripts/generate-supabase-seed.mjs",
  `-- Source: ${inputUrl}`,
  `-- Generated at: ${new Date().toISOString()}`,
  "",
  "begin;",
  "",
];

for (const ind of industries.values()) {
  lines.push(
    `insert into public.industries (name, slug) values (${sqlStr(ind.name)}, ${sqlStr(ind.slug)}) on conflict (slug) do update set name = excluded.name;`
  );
}
lines.push("");

for (const p of projects) {
  lines.push(`with upserted as (
  insert into public.projects (
    serial_no, name, slug, normalized_name, industry_id, industry_name,
    product_type, status, live_url, normalized_url, short_description,
    overview, is_description_draft, is_verified, published
  )
  values (
    ${p.sno ?? "null"}, ${sqlStr(p.name)}, ${sqlStr(p.slug)}, ${sqlStr(p.normalizedName)},
    (select id from public.industries where slug = ${sqlStr(p.industrySlug)}),
    ${sqlStr(p.industry)}, ${sqlStr(p.productType)}, ${sqlStr(p.status)},
    ${sqlStr(p.liveUrl)}, ${sqlStr(p.normalizedUrl)},
    ${sqlStr(`${p.name} is a ${p.productType} prototype tailored for the ${p.industry} sector. Review the live demo or approve a verified description in the admin panel.`)},
    ${sqlStr(`Prototype ${p.productType} solution built for ${p.industry}. Pending detailed admin verification.`)},
    true, false, true
  )
  on conflict (slug) do update set
    serial_no = excluded.serial_no,
    name = excluded.name,
    industry_id = excluded.industry_id,
    industry_name = excluded.industry_name,
    product_type = excluded.product_type,
    status = excluded.status,
    live_url = excluded.live_url,
    normalized_url = excluded.normalized_url
  returning id
)
insert into public.project_internal (project_id, work_done_by, source_type, source_ref, raw_industry)
select id, ${sqlStr(p.owner)}, 'google_sheet', ${sqlStr(inputUrl)}, ${sqlStr(p.rawIndustry)} from upserted
on conflict (project_id) do update set
  work_done_by = excluded.work_done_by,
  source_ref = excluded.source_ref,
  raw_industry = excluded.raw_industry;
`);
}

lines.push("commit;", "");

const outPath = path.join(process.cwd(), "supabase", "seed.sql");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, lines.join("\n"), "utf8");
console.log(`Generated ${outPath} with ${projects.length} projects across ${industries.size} industries.`);
