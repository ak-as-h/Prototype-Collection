import * as XLSX from "xlsx";
import mammoth from "mammoth";
import { extractText } from "unpdf";
import {
  normalizeIndustryName,
  normalizeProductType,
  normalizeProjectName,
  normalizeProjectUrl,
  normalizeStatus,
} from "../normalize";
import { decodeHtmlEntities, ensureHttpUrl } from "../utils";
import type { ImportPreviewRow, ProjectAdmin } from "../types";

export interface RawExtractedProject {
  serialNo: number | null;
  name: string;
  industryRaw: string;
  productType: string;
  status: string;
  liveUrl: string;
  workDoneBy: string;
  shortDescription?: string;
}

const HEADER_MATCHERS = {
  serialNo: ["s.no", "s no", "sno", "serial", "sr.", "sr no", "index", "#"],
  name: ["demo model", "project name", "prototype", "model", "project", "title", "name", "solution"],
  industry: ["industry", "sector", "domain", "vertical"],
  productType: ["product type", "product category", "type", "category", "platform", "solution type"],
  status: ["status", "stage", "state", "progress"],
  liveUrl: ["live link", "live url", "demo link", "demo url", "website", "url", "link"],
  workDoneBy: ["work done by", "developer", "built by", "owner", "assignee", "team", "author", "created by"],
  description: ["description", "short description", "summary", "overview", "details", "about"],
};

function findColumnIndex(headers: string[], candidates: string[]): number {
  const lowered = headers.map((h) => h.toLowerCase().trim().replace(/\s+/g, " "));
  for (const candidate of candidates) {
    const exact = lowered.findIndex((h) => h === candidate);
    if (exact !== -1) return exact;
  }
  for (const candidate of candidates) {
    const partial = lowered.findIndex((h) => h.includes(candidate));
    if (partial !== -1) return partial;
  }
  return -1;
}

export function mapTabularRowsToProjects(headers: string[], rows: string[][]): RawExtractedProject[] {
  const iSno = findColumnIndex(headers, HEADER_MATCHERS.serialNo);
  const iName = findColumnIndex(headers, HEADER_MATCHERS.name);
  const iIndustry = findColumnIndex(headers, HEADER_MATCHERS.industry);
  const iType = findColumnIndex(headers, HEADER_MATCHERS.productType);
  const iStatus = findColumnIndex(headers, HEADER_MATCHERS.status);
  const iUrl = findColumnIndex(headers, HEADER_MATCHERS.liveUrl);
  const iOwner = findColumnIndex(headers, HEADER_MATCHERS.workDoneBy);
  const iDesc = findColumnIndex(headers, HEADER_MATCHERS.description);

  // Fallback if headers didn't match standard names (e.g. headerless sheets matching ReachUs order)
  const usePositional = iName === -1 && headers.length >= 2;

  const projects: RawExtractedProject[] = [];
  for (const row of rows) {
    const get = (idx: number) => (idx >= 0 && idx < row.length ? String(row[idx] ?? "").trim() : "");
    const rawName = usePositional ? get(1) || get(0) : get(iName);
    if (!rawName || rawName.toLowerCase() === "demo model" || rawName.toLowerCase() === "project name") {
      continue;
    }

    const rawSno = usePositional ? get(0) : get(iSno);
    const parsedSno = rawSno ? Number.parseInt(rawSno.replace(/[^\d]/g, ""), 10) : Number.NaN;
    const rawUrl = usePositional ? get(5) : get(iUrl);

    projects.push({
      serialNo: Number.isFinite(parsedSno) ? parsedSno : null,
      name: rawName,
      industryRaw: (usePositional ? get(2) : get(iIndustry)) || "Other",
      productType: (usePositional ? get(3) : get(iType)) || "CRM",
      status: (usePositional ? get(4) : get(iStatus)) || "Working Demo",
      liveUrl: ensureHttpUrl(rawUrl) || rawUrl,
      workDoneBy: usePositional ? get(6) : get(iOwner),
      shortDescription: iDesc >= 0 ? get(iDesc) : "",
    });
  }

  return projects;
}

export function parseSpreadsheetBuffer(buffer: Buffer): {
  headers: string[];
  rows: string[][];
  projects: RawExtractedProject[];
} {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("The uploaded spreadsheet contains no sheets.");
  }
  const worksheet = workbook.Sheets[firstSheetName];
  const grid = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: "",
    raw: false,
  });

  const nonEmpty = grid
    .map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? "").trim()) : []))
    .filter((r) => r.some((cell) => cell !== ""));

  if (nonEmpty.length < 2) {
    throw new Error("The uploaded spreadsheet must contain a header row and at least one project row.");
  }

  const headers = nonEmpty[0];
  const rows = nonEmpty.slice(1);
  return {
    headers,
    rows,
    projects: mapTabularRowsToProjects(headers, rows),
  };
}

/**
 * Extracts structured project entries from plain text (used for DOCX paragraphs and PDF text).
 */
function parseStructuredTextToProjects(text: string): RawExtractedProject[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const projects: RawExtractedProject[] = [];

  // Pattern 1: Key-value blocks separated by blank lines or repeated "Project/Demo Model:" labels
  const kvBlocks: Record<string, string>[] = [];
  let current: Record<string, string> = {};
  const labelRe = /^(s\.?\s*no|serial|demo\s*model|project\s*name|project|name|title|industry|sector|product\s*type|type|status|live\s*link|live\s*url|url|link|website|work\s*done\s*by|developer|owner|description|summary)\s*[:\-]\s*(.+)$/i;

  for (const line of lines) {
    const match = line.match(labelRe);
    if (match) {
      const key = match[1].toLowerCase().replace(/[^a-z]/g, "");
      const value = match[2].trim();
      const isNewBlockKey =
        key === "sno" || key === "serial" || key === "demomodel" || key === "projectname" || key === "project" || key === "name" || key === "title";
      if (isNewBlockKey && (current.name || current.demomodel || current.projectname || current.project || current.title)) {
        kvBlocks.push(current);
        current = {};
      }
      current[key] = value;
    } else if (/^https?:\/\//i.test(line) && current && Object.keys(current).length > 0 && !current.liveurl && !current.livelink && !current.url) {
      current.url = line;
    }
  }
  if (Object.keys(current).length > 0) kvBlocks.push(current);

  for (const b of kvBlocks) {
    const name = b.demomodel || b.projectname || b.project || b.name || b.title || "";
    if (!name) continue;
    const rawSno = b.sno || b.serial || "";
    const sno = rawSno ? Number.parseInt(rawSno.replace(/[^\d]/g, ""), 10) : Number.NaN;
    const liveUrl = b.livelink || b.liveurl || b.url || b.link || b.website || "";
    projects.push({
      serialNo: Number.isFinite(sno) ? sno : null,
      name,
      industryRaw: b.industry || b.sector || "Other",
      productType: b.producttype || b.type || "CRM",
      status: b.status || "Working Demo",
      liveUrl: ensureHttpUrl(liveUrl) || liveUrl,
      workDoneBy: b.workdoneby || b.developer || b.owner || "",
      shortDescription: b.description || b.summary || "",
    });
  }

  if (projects.length > 0) return projects;

  // Pattern 2: Lines separated by pipes, tabs, or containing a URL
  const tabularLines = lines.filter((l) => l.includes("\t") || l.includes("|"));
  if (tabularLines.length >= 2) {
    const delim = tabularLines[0].includes("\t") ? "\t" : "|";
    const split = tabularLines.map((l) =>
      l
        .split(delim)
        .map((c) => c.trim())
        .filter((c, idx, arr) => !(delim === "|" && (idx === 0 || idx === arr.length - 1) && c === ""))
    );
    const mapped = mapTabularRowsToProjects(split[0], split.slice(1));
    if (mapped.length > 0) return mapped;
  }

  // Pattern 3: Line-by-line URL harvesting (last-resort fallback for unstructured PDFs/docs)
  let seq = 1;
  for (let i = 0; i < lines.length; i++) {
    const urlMatch = lines[i].match(/https?:\/\/[^\s,;)"]+/i);
    if (!urlMatch) continue;
    const url = urlMatch[0].replace(/[.,;]+$/, "");
    let label = lines[i].replace(urlMatch[0], "").replace(/^[\d.\-)\s]+/, "").replace(/[\s\-–|:]+$/, "").trim();
    if (!label && i > 0 && !/https?:\/\//i.test(lines[i - 1])) {
      label = lines[i - 1].replace(/^[\d.\-)\s]+/, "").slice(0, 80).trim();
    }
    if (!label) {
      try {
        label = new URL(url).hostname.replace(/^www\./i, "").split(".")[0];
      } catch {
        label = `Imported Project ${seq}`;
      }
    }
    projects.push({
      serialNo: seq++,
      name: label,
      industryRaw: "Other",
      productType: "CRM",
      status: "Working Demo",
      liveUrl: url,
      workDoneBy: "",
      shortDescription: "",
    });
  }

  return projects;
}

export async function parseDocxBuffer(buffer: Buffer): Promise<{
  projects: RawExtractedProject[];
  rawTextPreview: string;
}> {
  const htmlResult = await mammoth.convertToHtml({ buffer });
  const html = htmlResult.value || "";

  // First try extracting HTML tables (most common format for project lists in Word)
  const tableMatches = html.match(/<table[\s\S]*?<\/table>/gi) || [];
  for (const tableHtml of tableMatches) {
    const trMatches = tableHtml.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    const grid: string[][] = [];
    for (const tr of trMatches) {
      const cells = (tr.match(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi) || []).map((cell) =>
        decodeHtmlEntities(cell.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())
      );
      if (cells.some(Boolean)) grid.push(cells);
    }
    if (grid.length >= 2) {
      const projects = mapTabularRowsToProjects(grid[0], grid.slice(1));
      if (projects.length > 0) {
        return { projects, rawTextPreview: grid.slice(0, 6).map((r) => r.join(" | ")).join("\n") };
      }
    }
  }

  // Fallback to raw text extraction
  const textResult = await mammoth.extractRawText({ buffer });
  const text = textResult.value || "";
  return {
    projects: parseStructuredTextToProjects(text),
    rawTextPreview: text.slice(0, 800),
  };
}

export async function parsePdfBuffer(buffer: Buffer): Promise<{
  projects: RawExtractedProject[];
  rawTextPreview: string;
}> {
  const uint8 = new Uint8Array(buffer);
  const { text } = await extractText(uint8, { mergePages: true });
  const combined = Array.isArray(text) ? text.join("\n") : String(text || "");
  return {
    projects: parseStructuredTextToProjects(combined),
    rawTextPreview: combined.slice(0, 800),
  };
}

export function buildPreviewRowsWithDuplicates(
  rawProjects: RawExtractedProject[],
  existingProjects: ProjectAdmin[]
): ImportPreviewRow[] {
  const byName = new Map<string, ProjectAdmin>();
  const byUrl = new Map<string, ProjectAdmin>();

  for (const p of existingProjects) {
    const nKey = normalizeProjectName(p.name);
    const uKey = normalizeProjectUrl(p.liveUrl);
    if (nKey) byName.set(nKey, p);
    if (uKey) byUrl.set(uKey, p);
  }

  return rawProjects.map((item, idx) => {
    const industryName = normalizeIndustryName(item.industryRaw);
    const productType = normalizeProductType(item.productType);
    const status = normalizeStatus(item.status);
    const nameKey = normalizeProjectName(item.name);
    const urlKey = normalizeProjectUrl(item.liveUrl);

    const nameHit = nameKey ? byName.get(nameKey) : undefined;
    const urlHit = urlKey ? byUrl.get(urlKey) : undefined;

    let duplicateMatch: ImportPreviewRow["duplicateMatch"] = null;
    if (nameHit && urlHit && nameHit.id === urlHit.id) {
      duplicateMatch = { projectId: nameHit.id, projectName: nameHit.name, reason: "both" };
    } else if (urlHit) {
      duplicateMatch = { projectId: urlHit.id, projectName: urlHit.name, reason: "url" };
    } else if (nameHit) {
      duplicateMatch = { projectId: nameHit.id, projectName: nameHit.name, reason: "name" };
    }

    const warnings: string[] = [];
    if (!item.name.trim()) warnings.push("Missing project name");
    if (!item.liveUrl.trim()) warnings.push("Missing live URL");
    else if (!ensureHttpUrl(item.liveUrl)) warnings.push("Live URL may be malformed");
    if (item.industryRaw.trim() && item.industryRaw.trim().toLowerCase() !== industryName.toLowerCase()) {
      warnings.push(`Normalized industry "${item.industryRaw}" → "${industryName}"`);
    }

    const existingDesc = item.shortDescription?.trim() || "";
    return {
      tempId: `row-${Date.now()}-${idx}`,
      selected: true,
      serialNo: item.serialNo,
      name: item.name.trim(),
      industryRaw: item.industryRaw.trim(),
      industryName,
      productType,
      status,
      liveUrl: ensureHttpUrl(item.liveUrl) || item.liveUrl.trim(),
      workDoneBy: item.workDoneBy.trim(),
      shortDescription:
        existingDesc ||
        `${item.name.trim()} is a ${productType} prototype tailored for the ${industryName} sector. Pending live metadata verification and administrator review.`,
      overview: existingDesc || "",
      isDescriptionDraft: !existingDesc,
      pageTitle: "",
      metaDescription: "",
      thumbnailUrl: "",
      linkStatus: "unknown",
      linkHttpStatus: null,
      duplicateMatch,
      warnings,
    };
  });
}
