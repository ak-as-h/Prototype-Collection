import crypto from "node:crypto";
import { createSupabaseAdminClient } from "../supabase/admin";
import {
  getIndustryMeta,
  normalizeIndustryName,
  normalizeProductType,
  normalizeProjectName,
  normalizeProjectUrl,
  normalizeStatus,
  slugify,
} from "../normalize";
import {
  ensureHttpUrl,
  getDefaultGoogleSheetUrl,
  isSupabaseConfigured,
  isWorkingStatus,
} from "../utils";
import { fetchGoogleSheetData } from "../parsers/google-sheets";
import { mapTabularRowsToProjects } from "../parsers/documents";
import { composeProjectDescription, inspectLiveSite, resolveWebsiteThumbnail } from "../enricher";
import { readLocalStore, saveLocalUpload, writeLocalStore } from "./local-store";
import type {
  Enquiry,
  EnquiryStatus,
  GoogleSheetSettings,
  ImportLog,
  Industry,
  LinkStatus,
  PortfolioStats,
  ProjectAdmin,
  ProjectPublic,
  SourceType,
  StorageBackend,
} from "../types";

export function getStorageBackend(): StorageBackend {
  return isSupabaseConfigured() ? "supabase" : "local";
}

export function toPublicProject(p: ProjectAdmin): ProjectPublic {
  return {
    id: p.id,
    serialNo: p.serialNo,
    name: p.name,
    slug: p.slug,
    industryId: p.industryId,
    industryName: p.industryName,
    productType: p.productType,
    status: p.status,
    liveUrl: p.liveUrl,
    thumbnailUrl: p.thumbnailUrl,
    shortDescription: p.shortDescription,
    overview: p.overview,
    businessProblems: p.businessProblems,
    keyFunctionalities: p.keyFunctionalities,
    businessBenefits: p.businessBenefits,
    isDescriptionDraft: p.isDescriptionDraft,
    isVerified: p.isVerified,
    published: p.published,
    linkStatus: p.linkStatus,
    linkHttpStatus: p.linkHttpStatus,
    linkCheckedAt: p.linkCheckedAt,
    pageTitle: p.pageTitle,
    metaDescription: p.metaDescription,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

// ============================================================
// Row mappers for Supabase
// ============================================================
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapIndustryRow(row: any): Industry {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description || "",
    aliases: Array.isArray(row.aliases) ? row.aliases : [],
    icon: row.icon || "Layers",
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProjectRow(row: any): ProjectAdmin {
  const internal = Array.isArray(row.project_internal)
    ? row.project_internal[0]
    : row.project_internal;
  return {
    id: row.id,
    serialNo: row.serial_no ?? null,
    name: row.name,
    slug: row.slug,
    normalizedName: row.normalized_name || normalizeProjectName(row.name),
    industryId: row.industry_id ?? null,
    industryName: row.industry_name,
    productType: row.product_type || "CRM",
    status: row.status || "Working Demo",
    liveUrl: row.live_url || "",
    normalizedUrl: row.normalized_url || normalizeProjectUrl(row.live_url || ""),
    thumbnailUrl: row.thumbnail_url || "",
    thumbnailStoragePath: row.thumbnail_storage_path || "",
    shortDescription: row.short_description || "",
    overview: row.overview || "",
    businessProblems: Array.isArray(row.business_problems) ? row.business_problems : [],
    keyFunctionalities: Array.isArray(row.key_functionalities) ? row.key_functionalities : [],
    businessBenefits: Array.isArray(row.business_benefits) ? row.business_benefits : [],
    isDescriptionDraft: Boolean(row.is_description_draft),
    isVerified: Boolean(row.is_verified),
    published: Boolean(row.published),
    linkStatus: (row.link_status as LinkStatus) || "unknown",
    linkHttpStatus: row.link_http_status ?? null,
    linkCheckedAt: row.link_checked_at ?? null,
    pageTitle: row.page_title || "",
    metaDescription: row.meta_description || "",
    workDoneBy: internal?.work_done_by || "",
    sourceType: (internal?.source_type as SourceType) || "manual",
    sourceRef: internal?.source_ref || "",
    rawIndustry: internal?.raw_industry || row.industry_name,
    internalNotes: internal?.internal_notes || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapEnquiryRow(row: any): Enquiry {
  return {
    id: row.id,
    fullName: row.full_name,
    companyName: row.company_name || "",
    email: row.email,
    phone: row.phone || "",
    projectId: row.project_id ?? null,
    interestedProject: row.interested_project || "",
    industry: row.industry || "",
    requirements: row.requirements,
    status: (row.status as EnquiryStatus) || "new",
    adminNotes: row.admin_notes || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapImportLogRow(row: any): ImportLog {
  return {
    id: row.id,
    sourceType: (row.source_type as SourceType) || "manual",
    sourceName: row.source_name,
    totalRows: Number(row.total_rows ?? 0),
    createdCount: Number(row.created_count ?? 0),
    updatedCount: Number(row.updated_count ?? 0),
    skippedCount: Number(row.skipped_count ?? 0),
    importedBy: row.imported_by || "",
    createdAt: row.created_at,
  };
}

function makeUniqueSlug(baseName: string, existingSlugs: Set<string>): string {
  const base = slugify(baseName) || "project";
  if (!existingSlugs.has(base)) {
    existingSlugs.add(base);
    return base;
  }
  let counter = 2;
  while (existingSlugs.has(`${base}-${counter}`)) counter++;
  const unique = `${base}-${counter}`;
  existingSlugs.add(unique);
  return unique;
}

// Avoid duplicate concurrent bootstrap runs in local mode
let bootstrapPromise: Promise<void> | null = null;

export async function ensureInitialDataBootstrapped(): Promise<void> {
  if (isSupabaseConfigured()) return;
  const store = readLocalStore();
  if (store.bootstrapped && store.projects.length > 0) return;
  if (store.bootstrapped && store.projects.length === 0) return;

  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      try {
        const defaultUrl = store.settings.googleSheet.defaultUrl || getDefaultGoogleSheetUrl();
        const sheet = await fetchGoogleSheetData({ sheetUrl: defaultUrl });
        const rawProjects = mapTabularRowsToProjects(sheet.headers, sheet.rows);
        if (rawProjects.length === 0) return;

        // Inspect live sites in parallel (bounded timeout per site inside inspectLiveSite)
        const enriched = await Promise.all(
          rawProjects.map(async (raw) => {
            const industryName = normalizeIndustryName(raw.industryRaw);
            const productType = normalizeProductType(raw.productType);
            const status = normalizeStatus(raw.status);
            const liveUrl = ensureHttpUrl(raw.liveUrl) || raw.liveUrl;
            const inspection = await inspectLiveSite(liveUrl);
            const desc = composeProjectDescription({
              name: raw.name,
              industryName,
              productType,
              pageTitle: inspection.pageTitle,
              metaDescription: inspection.metaDescription,
              h1: inspection.h1,
              reachable: inspection.reachable,
            });
            return {
              serialNo: raw.serialNo,
              name: raw.name,
              industryName,
              rawIndustry: raw.industryRaw,
              productType,
              status,
              liveUrl,
              workDoneBy: raw.workDoneBy,
              shortDescription: raw.shortDescription?.trim() || desc.shortDescription,
              overview: raw.shortDescription?.trim() || desc.overview,
              isDescriptionDraft: raw.shortDescription?.trim() ? false : desc.isDescriptionDraft,
              isVerified: raw.shortDescription?.trim() ? true : desc.isVerified,
              thumbnailUrl: inspection.ogImage || "",
              linkStatus: inspection.linkStatus,
              linkHttpStatus: inspection.httpStatus,
              linkCheckedAt: new Date().toISOString(),
              pageTitle: inspection.pageTitle,
              metaDescription: inspection.metaDescription,
              published: true,
              sourceType: "google_sheet" as SourceType,
              sourceRef: defaultUrl,
            };
          })
        );

        await upsertImportedProjects({
          items: enriched,
          sourceType: "google_sheet",
          sourceName: `Initial Google Sheet Sync (${sheet.authMethod})`,
          updateExisting: true,
          importedBy: "system-bootstrap",
        });

        const updated = readLocalStore();
        updated.bootstrapped = true;
        updated.settings.googleSheet.lastSyncedAt = new Date().toISOString();
        writeLocalStore(updated);
      } catch (err) {
        console.warn("[bootstrap] Could not auto-sync initial Google Sheet:", err);
      } finally {
        bootstrapPromise = null;
      }
    })();
  }

  await bootstrapPromise;
}

// ============================================================
// Industries
// ============================================================
export async function listIndustries(): Promise<Industry[]> {
  await ensureInitialDataBootstrapped();

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const [{ data: indRows, error: indErr }, { data: projRows }] = await Promise.all([
      supabase.from("industries").select("*").order("sort_order", { ascending: true }).order("name", { ascending: true }),
      supabase.from("projects").select("industry_name, published"),
    ]);
    if (indErr) throw indErr;

    const counts = new Map<string, number>();
    for (const p of projRows || []) {
      if (p.published) {
        counts.set(p.industry_name, (counts.get(p.industry_name) || 0) + 1);
      }
    }
    return (indRows || []).map((row) => ({
      ...mapIndustryRow(row),
      projectCount: counts.get(row.name) || 0,
    }));
  }

  const store = readLocalStore();
  const counts = new Map<string, number>();
  for (const p of store.projects) {
    if (p.published) {
      counts.set(p.industryName, (counts.get(p.industryName) || 0) + 1);
    }
  }
  return [...store.industries]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    .map((ind) => ({ ...ind, projectCount: counts.get(ind.name) || 0 }));
}

export async function ensureIndustry(rawName: string): Promise<Industry> {
  const name = normalizeIndustryName(rawName);
  const slug = slugify(name) || "other";
  const meta = getIndustryMeta(name);
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data: existing } = await supabase
      .from("industries")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (existing) return mapIndustryRow(existing);

    const { data: inserted, error } = await supabase
      .from("industries")
      .insert({
        name,
        slug,
        description: meta.description,
        aliases: meta.aliases,
        icon: meta.icon,
      })
      .select("*")
      .single();
    if (error) {
      // Handle race condition
      const { data: retry } = await supabase.from("industries").select("*").eq("slug", slug).single();
      if (retry) return mapIndustryRow(retry);
      throw error;
    }
    return mapIndustryRow(inserted);
  }

  const store = readLocalStore();
  const existing = store.industries.find(
    (i) => i.slug === slug || i.name.toLowerCase() === name.toLowerCase()
  );
  if (existing) return existing;

  const created: Industry = {
    id: crypto.randomUUID(),
    name,
    slug,
    description: meta.description,
    aliases: meta.aliases,
    icon: meta.icon,
    sortOrder: store.industries.length + 1,
    createdAt: now,
    updatedAt: now,
  };
  store.industries.push(created);
  writeLocalStore(store);
  return created;
}

export async function saveIndustry(input: {
  id?: string;
  name: string;
  description?: string;
  aliases?: string[];
  icon?: string;
}): Promise<Industry> {
  const name = input.name.trim();
  const slug = slugify(name) || "other";
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    if (input.id) {
      const { data: oldRow } = await supabase.from("industries").select("name").eq("id", input.id).single();
      const { data, error } = await supabase
        .from("industries")
        .update({
          name,
          slug,
          description: input.description ?? "",
          aliases: input.aliases ?? [],
          icon: input.icon ?? "Layers",
        })
        .eq("id", input.id)
        .select("*")
        .single();
      if (error) throw error;
      if (oldRow && oldRow.name !== name) {
        await supabase.from("projects").update({ industry_name: name }).eq("industry_id", input.id);
      }
      return mapIndustryRow(data);
    }
    const { data, error } = await supabase
      .from("industries")
      .insert({
        name,
        slug,
        description: input.description ?? "",
        aliases: input.aliases ?? [],
        icon: input.icon ?? "Layers",
      })
      .select("*")
      .single();
    if (error) throw error;
    return mapIndustryRow(data);
  }

  const store = readLocalStore();
  if (input.id) {
    const idx = store.industries.findIndex((i) => i.id === input.id);
    if (idx === -1) throw new Error("Industry not found.");
    const oldName = store.industries[idx].name;
    store.industries[idx] = {
      ...store.industries[idx],
      name,
      slug,
      description: input.description ?? store.industries[idx].description,
      aliases: input.aliases ?? store.industries[idx].aliases,
      icon: input.icon ?? store.industries[idx].icon,
      updatedAt: now,
    };
    if (oldName !== name) {
      for (const p of store.projects) {
        if (p.industryId === input.id || p.industryName === oldName) {
          p.industryName = name;
          p.updatedAt = now;
        }
      }
    }
    writeLocalStore(store);
    return store.industries[idx];
  }

  const duplicate = store.industries.find((i) => i.slug === slug);
  if (duplicate) throw new Error(`Industry "${name}" already exists.`);
  const created: Industry = {
    id: crypto.randomUUID(),
    name,
    slug,
    description: input.description ?? "",
    aliases: input.aliases ?? [],
    icon: input.icon ?? "Layers",
    sortOrder: store.industries.length + 1,
    createdAt: now,
    updatedAt: now,
  };
  store.industries.push(created);
  writeLocalStore(store);
  return created;
}

export async function deleteIndustry(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("industries").delete().eq("id", id);
    if (error) throw error;
    return;
  }
  const store = readLocalStore();
  store.industries = store.industries.filter((i) => i.id !== id);
  for (const p of store.projects) {
    if (p.industryId === id) p.industryId = null;
  }
  writeLocalStore(store);
}

// ============================================================
// Projects
// ============================================================
async function listProjectsAdminRaw(): Promise<ProjectAdmin[]> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("projects")
      .select("*, project_internal(*)")
      .order("serial_no", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []).map(mapProjectRow);
  }

  const store = readLocalStore();
  return [...store.projects].sort((a, b) => {
    if (a.serialNo !== null && b.serialNo !== null) return a.serialNo - b.serialNo;
    if (a.serialNo !== null) return -1;
    if (b.serialNo !== null) return 1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function listProjectsAdmin(): Promise<ProjectAdmin[]> {
  await ensureInitialDataBootstrapped();
  return listProjectsAdminRaw();
}

export async function listProjectsPublic(): Promise<ProjectPublic[]> {
  const all = await listProjectsAdmin();
  return all.filter((p) => p.published).map(toPublicProject);
}

export async function getProjectBySlugPublic(slug: string): Promise<ProjectPublic | null> {
  await ensureInitialDataBootstrapped();
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();
    if (error) throw error;
    return data ? toPublicProject(mapProjectRow(data)) : null;
  }
  const store = readLocalStore();
  const found = store.projects.find((p) => p.slug === slug && p.published);
  return found ? toPublicProject(found) : null;
}

async function getProjectByIdAdminRaw(id: string): Promise<ProjectAdmin | null> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("projects")
      .select("*, project_internal(*)")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data ? mapProjectRow(data) : null;
  }
  const store = readLocalStore();
  return store.projects.find((p) => p.id === id) || null;
}

export async function getProjectByIdAdmin(id: string): Promise<ProjectAdmin | null> {
  await ensureInitialDataBootstrapped();
  return getProjectByIdAdminRaw(id);
}

export interface ProjectUpsertInput {
  serialNo?: number | null;
  name: string;
  slug?: string;
  industryName: string;
  rawIndustry?: string;
  productType: string;
  status: string;
  liveUrl: string;
  thumbnailUrl?: string;
  thumbnailStoragePath?: string;
  shortDescription?: string;
  overview?: string;
  businessProblems?: string[];
  keyFunctionalities?: string[];
  businessBenefits?: string[];
  isDescriptionDraft?: boolean;
  isVerified?: boolean;
  published?: boolean;
  linkStatus?: LinkStatus;
  linkHttpStatus?: number | null;
  linkCheckedAt?: string | null;
  pageTitle?: string;
  metaDescription?: string;
  workDoneBy?: string;
  sourceType?: SourceType;
  sourceRef?: string;
  internalNotes?: string;
}

export async function createProject(input: ProjectUpsertInput): Promise<ProjectAdmin> {
  const industry = await ensureIndustry(input.industryName);
  const now = new Date().toISOString();
  const liveUrl = ensureHttpUrl(input.liveUrl) || input.liveUrl.trim();
  const productType = normalizeProductType(input.productType);
  const status = normalizeStatus(input.status);

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data: slugRows } = await supabase.from("projects").select("slug");
    const slugSet = new Set((slugRows || []).map((r) => r.slug as string));
    const slug = makeUniqueSlug(input.slug || input.name, slugSet);

    const { data, error } = await supabase
      .from("projects")
      .insert({
        serial_no: input.serialNo ?? null,
        name: input.name.trim(),
        slug,
        normalized_name: normalizeProjectName(input.name),
        industry_id: industry.id,
        industry_name: industry.name,
        product_type: productType,
        status,
        live_url: liveUrl,
        normalized_url: normalizeProjectUrl(liveUrl),
        thumbnail_url: input.thumbnailUrl || "",
        thumbnail_storage_path: input.thumbnailStoragePath || "",
        short_description: input.shortDescription || "",
        overview: input.overview || input.shortDescription || "",
        business_problems: input.businessProblems || [],
        key_functionalities: input.keyFunctionalities || [],
        business_benefits: input.businessBenefits || [],
        is_description_draft: input.isDescriptionDraft ?? false,
        is_verified: input.isVerified ?? false,
        published: input.published ?? true,
        link_status: input.linkStatus || "unknown",
        link_http_status: input.linkHttpStatus ?? null,
        link_checked_at: input.linkCheckedAt ?? null,
        page_title: input.pageTitle || "",
        meta_description: input.metaDescription || "",
      })
      .select("*")
      .single();
    if (error) throw error;

    await supabase.from("project_internal").upsert({
      project_id: data.id,
      work_done_by: input.workDoneBy || "",
      source_type: input.sourceType || "manual",
      source_ref: input.sourceRef || "",
      raw_industry: input.rawIndustry || input.industryName,
      internal_notes: input.internalNotes || "",
    });

    return { ...mapProjectRow(data), workDoneBy: input.workDoneBy || "", sourceType: input.sourceType || "manual", sourceRef: input.sourceRef || "", rawIndustry: input.rawIndustry || input.industryName, internalNotes: input.internalNotes || "" };
  }

  const store = readLocalStore();
  const slugSet = new Set(store.projects.map((p) => p.slug));
  const slug = makeUniqueSlug(input.slug || input.name, slugSet);

  const project: ProjectAdmin = {
    id: crypto.randomUUID(),
    serialNo: input.serialNo ?? (store.projects.length > 0 ? Math.max(...store.projects.map((p) => p.serialNo || 0)) + 1 : 1),
    name: input.name.trim(),
    slug,
    normalizedName: normalizeProjectName(input.name),
    industryId: industry.id,
    industryName: industry.name,
    productType,
    status,
    liveUrl,
    normalizedUrl: normalizeProjectUrl(liveUrl),
    thumbnailUrl: input.thumbnailUrl || "",
    thumbnailStoragePath: input.thumbnailStoragePath || "",
    shortDescription: input.shortDescription || "",
    overview: input.overview || input.shortDescription || "",
    businessProblems: input.businessProblems || [],
    keyFunctionalities: input.keyFunctionalities || [],
    businessBenefits: input.businessBenefits || [],
    isDescriptionDraft: input.isDescriptionDraft ?? false,
    isVerified: input.isVerified ?? false,
    published: input.published ?? true,
    linkStatus: input.linkStatus || "unknown",
    linkHttpStatus: input.linkHttpStatus ?? null,
    linkCheckedAt: input.linkCheckedAt ?? null,
    pageTitle: input.pageTitle || "",
    metaDescription: input.metaDescription || "",
    workDoneBy: input.workDoneBy || "",
    sourceType: input.sourceType || "manual",
    sourceRef: input.sourceRef || "",
    rawIndustry: input.rawIndustry || input.industryName,
    internalNotes: input.internalNotes || "",
    createdAt: now,
    updatedAt: now,
  };
  store.projects.push(project);
  store.bootstrapped = true;
  writeLocalStore(store);
  return project;
}

export async function updateProject(
  id: string,
  patch: Partial<ProjectUpsertInput>
): Promise<ProjectAdmin> {
  const existing = await getProjectByIdAdminRaw(id);
  if (!existing) throw new Error("Project not found.");

  const industry = patch.industryName
    ? await ensureIndustry(patch.industryName)
    : existing.industryId
    ? { id: existing.industryId, name: existing.industryName }
    : await ensureIndustry(existing.industryName);

  const nextName = patch.name !== undefined ? patch.name.trim() : existing.name;
  const nextLiveUrl =
    patch.liveUrl !== undefined
      ? ensureHttpUrl(patch.liveUrl) || patch.liveUrl.trim()
      : existing.liveUrl;
  const nextProductType =
    patch.productType !== undefined
      ? normalizeProductType(patch.productType)
      : existing.productType;
  const nextStatus =
    patch.status !== undefined ? normalizeStatus(patch.status) : existing.status;
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("projects")
      .update({
        serial_no: patch.serialNo !== undefined ? patch.serialNo : existing.serialNo,
        name: nextName,
        slug: patch.slug ? slugify(patch.slug) : existing.slug,
        normalized_name: normalizeProjectName(nextName),
        industry_id: industry.id,
        industry_name: industry.name,
        product_type: nextProductType,
        status: nextStatus,
        live_url: nextLiveUrl,
        normalized_url: normalizeProjectUrl(nextLiveUrl),
        thumbnail_url: patch.thumbnailUrl !== undefined ? patch.thumbnailUrl : existing.thumbnailUrl,
        thumbnail_storage_path:
          patch.thumbnailStoragePath !== undefined
            ? patch.thumbnailStoragePath
            : existing.thumbnailStoragePath,
        short_description:
          patch.shortDescription !== undefined ? patch.shortDescription : existing.shortDescription,
        overview: patch.overview !== undefined ? patch.overview : existing.overview,
        business_problems:
          patch.businessProblems !== undefined ? patch.businessProblems : existing.businessProblems,
        key_functionalities:
          patch.keyFunctionalities !== undefined
            ? patch.keyFunctionalities
            : existing.keyFunctionalities,
        business_benefits:
          patch.businessBenefits !== undefined ? patch.businessBenefits : existing.businessBenefits,
        is_description_draft:
          patch.isDescriptionDraft !== undefined
            ? patch.isDescriptionDraft
            : existing.isDescriptionDraft,
        is_verified: patch.isVerified !== undefined ? patch.isVerified : existing.isVerified,
        published: patch.published !== undefined ? patch.published : existing.published,
        link_status: patch.linkStatus !== undefined ? patch.linkStatus : existing.linkStatus,
        link_http_status:
          patch.linkHttpStatus !== undefined ? patch.linkHttpStatus : existing.linkHttpStatus,
        link_checked_at:
          patch.linkCheckedAt !== undefined ? patch.linkCheckedAt : existing.linkCheckedAt,
        page_title: patch.pageTitle !== undefined ? patch.pageTitle : existing.pageTitle,
        meta_description:
          patch.metaDescription !== undefined ? patch.metaDescription : existing.metaDescription,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;

    await supabase.from("project_internal").upsert({
      project_id: id,
      work_done_by: patch.workDoneBy !== undefined ? patch.workDoneBy : existing.workDoneBy,
      source_type: patch.sourceType !== undefined ? patch.sourceType : existing.sourceType,
      source_ref: patch.sourceRef !== undefined ? patch.sourceRef : existing.sourceRef,
      raw_industry: patch.rawIndustry !== undefined ? patch.rawIndustry : existing.rawIndustry,
      internal_notes: patch.internalNotes !== undefined ? patch.internalNotes : existing.internalNotes,
    });

    const refreshed = await getProjectByIdAdminRaw(data.id);
    if (!refreshed) throw new Error("Failed to reload updated project.");
    return refreshed;
  }

  const store = readLocalStore();
  const idx = store.projects.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error("Project not found.");

  store.projects[idx] = {
    ...existing,
    serialNo: patch.serialNo !== undefined ? patch.serialNo : existing.serialNo,
    name: nextName,
    slug: patch.slug ? slugify(patch.slug) : existing.slug,
    normalizedName: normalizeProjectName(nextName),
    industryId: industry.id,
    industryName: industry.name,
    productType: nextProductType,
    status: nextStatus,
    liveUrl: nextLiveUrl,
    normalizedUrl: normalizeProjectUrl(nextLiveUrl),
    thumbnailUrl: patch.thumbnailUrl !== undefined ? patch.thumbnailUrl : existing.thumbnailUrl,
    thumbnailStoragePath:
      patch.thumbnailStoragePath !== undefined
        ? patch.thumbnailStoragePath
        : existing.thumbnailStoragePath,
    shortDescription:
      patch.shortDescription !== undefined ? patch.shortDescription : existing.shortDescription,
    overview: patch.overview !== undefined ? patch.overview : existing.overview,
    businessProblems:
      patch.businessProblems !== undefined ? patch.businessProblems : existing.businessProblems,
    keyFunctionalities:
      patch.keyFunctionalities !== undefined
        ? patch.keyFunctionalities
        : existing.keyFunctionalities,
    businessBenefits:
      patch.businessBenefits !== undefined ? patch.businessBenefits : existing.businessBenefits,
    isDescriptionDraft:
      patch.isDescriptionDraft !== undefined
        ? patch.isDescriptionDraft
        : existing.isDescriptionDraft,
    isVerified: patch.isVerified !== undefined ? patch.isVerified : existing.isVerified,
    published: patch.published !== undefined ? patch.published : existing.published,
    linkStatus: patch.linkStatus !== undefined ? patch.linkStatus : existing.linkStatus,
    linkHttpStatus:
      patch.linkHttpStatus !== undefined ? patch.linkHttpStatus : existing.linkHttpStatus,
    linkCheckedAt:
      patch.linkCheckedAt !== undefined ? patch.linkCheckedAt : existing.linkCheckedAt,
    pageTitle: patch.pageTitle !== undefined ? patch.pageTitle : existing.pageTitle,
    metaDescription:
      patch.metaDescription !== undefined ? patch.metaDescription : existing.metaDescription,
    workDoneBy: patch.workDoneBy !== undefined ? patch.workDoneBy : existing.workDoneBy,
    sourceType: patch.sourceType !== undefined ? patch.sourceType : existing.sourceType,
    sourceRef: patch.sourceRef !== undefined ? patch.sourceRef : existing.sourceRef,
    rawIndustry: patch.rawIndustry !== undefined ? patch.rawIndustry : existing.rawIndustry,
    internalNotes: patch.internalNotes !== undefined ? patch.internalNotes : existing.internalNotes,
    updatedAt: now,
  };
  writeLocalStore(store);
  return store.projects[idx];
}

export async function deleteProject(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) throw error;
    return;
  }
  const store = readLocalStore();
  store.projects = store.projects.filter((p) => p.id !== id);
  writeLocalStore(store);
}

export async function upsertImportedProjects(opts: {
  items: ProjectUpsertInput[];
  sourceType: SourceType;
  sourceName: string;
  updateExisting: boolean;
  importedBy: string;
}): Promise<{ createdCount: number; updatedCount: number; skippedCount: number }> {
  const existingAll = await listProjectsAdminRaw();
  const byUrl = new Map<string, ProjectAdmin>();
  const byName = new Map<string, ProjectAdmin>();

  for (const p of existingAll) {
    const uk = normalizeProjectUrl(p.liveUrl);
    const nk = normalizeProjectName(p.name);
    if (uk) byUrl.set(uk, p);
    if (nk) byName.set(nk, p);
  }

  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;

  for (const item of opts.items) {
    if (!item.name || !item.name.trim()) {
      skippedCount++;
      continue;
    }
    const urlKey = normalizeProjectUrl(item.liveUrl);
    const nameKey = normalizeProjectName(item.name);
    const match = (urlKey ? byUrl.get(urlKey) : undefined) || (nameKey ? byName.get(nameKey) : undefined);

    if (match) {
      if (!opts.updateExisting) {
        skippedCount++;
        continue;
      }
      // Preserve curated admin-approved descriptions & custom thumbnails during spreadsheet re-imports
      const keepCuratedDesc = !match.isDescriptionDraft && Boolean(match.shortDescription);
      const updated = await updateProject(match.id, {
        serialNo: item.serialNo ?? match.serialNo,
        name: item.name,
        industryName: item.industryName,
        rawIndustry: item.rawIndustry || match.rawIndustry,
        productType: item.productType || match.productType,
        status: item.status || match.status,
        liveUrl: item.liveUrl || match.liveUrl,
        workDoneBy: item.workDoneBy || match.workDoneBy,
        sourceType: opts.sourceType,
        sourceRef: item.sourceRef || opts.sourceName,
        shortDescription: keepCuratedDesc ? match.shortDescription : item.shortDescription || match.shortDescription,
        overview: keepCuratedDesc ? match.overview : item.overview || match.overview,
        isDescriptionDraft: keepCuratedDesc ? match.isDescriptionDraft : item.isDescriptionDraft ?? match.isDescriptionDraft,
        isVerified: keepCuratedDesc ? match.isVerified : item.isVerified ?? match.isVerified,
        thumbnailUrl: match.thumbnailUrl || item.thumbnailUrl || "",
        linkStatus: item.linkStatus && item.linkStatus !== "unknown" ? item.linkStatus : match.linkStatus,
        linkHttpStatus: item.linkHttpStatus ?? match.linkHttpStatus,
        linkCheckedAt: item.linkCheckedAt ?? match.linkCheckedAt,
        pageTitle: item.pageTitle || match.pageTitle,
        metaDescription: item.metaDescription || match.metaDescription,
      });
      if (urlKey) byUrl.set(urlKey, updated);
      if (nameKey) byName.set(nameKey, updated);
      updatedCount++;
    } else {
      const created = await createProject({
        ...item,
        sourceType: opts.sourceType,
        sourceRef: item.sourceRef || opts.sourceName,
        published: item.published ?? true,
      });
      if (urlKey) byUrl.set(urlKey, created);
      if (nameKey) byName.set(nameKey, created);
      createdCount++;
    }
  }

  // Record import log
  await addImportLog({
    sourceType: opts.sourceType,
    sourceName: opts.sourceName,
    totalRows: opts.items.length,
    createdCount,
    updatedCount,
    skippedCount,
    importedBy: opts.importedBy,
  });

  if (opts.sourceType === "google_sheet") {
    await updateGoogleSheetSettings({ lastSyncedAt: new Date().toISOString() });
  }

  return { createdCount, updatedCount, skippedCount };
}

export async function enrichProjectFromLiveUrl(id: string): Promise<ProjectAdmin> {
  const project = await getProjectByIdAdmin(id);
  if (!project) throw new Error("Project not found.");
  if (!project.liveUrl) throw new Error("Project does not have a live URL.");

  const inspection = await inspectLiveSite(project.liveUrl);
  const thumbnail = project.thumbnailUrl
    ? project.thumbnailUrl
    : await resolveWebsiteThumbnail(project.liveUrl, inspection.ogImage);

  const shouldRefreshCopy = project.isDescriptionDraft || !project.shortDescription.trim();
  const desc = shouldRefreshCopy
    ? composeProjectDescription({
        name: project.name,
        industryName: project.industryName,
        productType: project.productType,
        pageTitle: inspection.pageTitle,
        metaDescription: inspection.metaDescription,
        h1: inspection.h1,
        reachable: inspection.reachable,
      })
    : null;

  return updateProject(id, {
    linkStatus: inspection.linkStatus,
    linkHttpStatus: inspection.httpStatus,
    linkCheckedAt: new Date().toISOString(),
    pageTitle: inspection.pageTitle || project.pageTitle,
    metaDescription: inspection.metaDescription || project.metaDescription,
    thumbnailUrl: thumbnail || project.thumbnailUrl,
    ...(desc
      ? {
          shortDescription: desc.shortDescription,
          overview: desc.overview,
          isDescriptionDraft: desc.isDescriptionDraft,
          isVerified: desc.isVerified,
        }
      : {}),
  });
}

// ============================================================
// Thumbnail Uploads
// ============================================================
export async function uploadThumbnailFile(
  buffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<{ publicUrl: string; storagePath: string }> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const ext = originalName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
    const storagePath = `thumbnails/thumb-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const { error } = await supabase.storage
      .from("project-thumbnails")
      .upload(storagePath, buffer, {
        contentType: mimeType || "image/png",
        upsert: true,
      });
    if (error) throw error;
    const { data } = supabase.storage.from("project-thumbnails").getPublicUrl(storagePath);
    return { publicUrl: data.publicUrl, storagePath };
  }

  const saved = saveLocalUpload(buffer, originalName);
  return { publicUrl: saved.publicUrl, storagePath: saved.filename };
}

// ============================================================
// Enquiries
// ============================================================
export async function createEnquiry(input: {
  fullName: string;
  companyName?: string;
  email: string;
  phone?: string;
  projectId?: string | null;
  interestedProject?: string;
  industry?: string;
  requirements: string;
}): Promise<Enquiry> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("enquiries")
      .insert({
        full_name: input.fullName.trim(),
        company_name: (input.companyName || "").trim(),
        email: input.email.trim(),
        phone: (input.phone || "").trim(),
        project_id: input.projectId || null,
        interested_project: (input.interestedProject || "").trim(),
        industry: (input.industry || "").trim(),
        requirements: input.requirements.trim(),
        status: "new",
      })
      .select("*")
      .single();
    if (error) throw error;
    return mapEnquiryRow(data);
  }

  const store = readLocalStore();
  const created: Enquiry = {
    id: crypto.randomUUID(),
    fullName: input.fullName.trim(),
    companyName: (input.companyName || "").trim(),
    email: input.email.trim(),
    phone: (input.phone || "").trim(),
    projectId: input.projectId || null,
    interestedProject: (input.interestedProject || "").trim(),
    industry: (input.industry || "").trim(),
    requirements: input.requirements.trim(),
    status: "new",
    adminNotes: "",
    createdAt: now,
    updatedAt: now,
  };
  store.enquiries.unshift(created);
  writeLocalStore(store);
  return created;
}

export async function listEnquiries(): Promise<Enquiry[]> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []).map(mapEnquiryRow);
  }
  return readLocalStore().enquiries;
}

export async function updateEnquiry(
  id: string,
  patch: { status?: EnquiryStatus; adminNotes?: string }
): Promise<Enquiry> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("enquiries")
      .update({
        ...(patch.status ? { status: patch.status } : {}),
        ...(patch.adminNotes !== undefined ? { admin_notes: patch.adminNotes } : {}),
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw error;
    return mapEnquiryRow(data);
  }
  const store = readLocalStore();
  const idx = store.enquiries.findIndex((e) => e.id === id);
  if (idx === -1) throw new Error("Enquiry not found.");
  store.enquiries[idx] = {
    ...store.enquiries[idx],
    ...(patch.status ? { status: patch.status } : {}),
    ...(patch.adminNotes !== undefined ? { adminNotes: patch.adminNotes } : {}),
    updatedAt: now,
  };
  writeLocalStore(store);
  return store.enquiries[idx];
}

export async function deleteEnquiry(id: string): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.from("enquiries").delete().eq("id", id);
    if (error) throw error;
    return;
  }
  const store = readLocalStore();
  store.enquiries = store.enquiries.filter((e) => e.id !== id);
  writeLocalStore(store);
}

// ============================================================
// Logs & Settings
// ============================================================
export async function addImportLog(input: Omit<ImportLog, "id" | "createdAt">): Promise<void> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    await supabase.from("import_logs").insert({
      source_type: input.sourceType,
      source_name: input.sourceName,
      total_rows: input.totalRows,
      created_count: input.createdCount,
      updated_count: input.updatedCount,
      skipped_count: input.skippedCount,
      imported_by: input.importedBy,
    });
    return;
  }
  const store = readLocalStore();
  store.importLogs.unshift({ id: crypto.randomUUID(), ...input, createdAt: now });
  store.importLogs = store.importLogs.slice(0, 50);
  writeLocalStore(store);
}

export async function listImportLogs(): Promise<ImportLog[]> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from("import_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw error;
    return (data || []).map(mapImportLogRow);
  }
  return readLocalStore().importLogs;
}

export async function getGoogleSheetSettings(): Promise<GoogleSheetSettings> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    const { data } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "google_sheet")
      .maybeSingle();
    return {
      defaultUrl: data?.value?.default_url || getDefaultGoogleSheetUrl(),
      lastSyncedAt: data?.value?.last_synced_at ?? null,
    };
  }
  return readLocalStore().settings.googleSheet;
}

export async function updateGoogleSheetSettings(
  patch: Partial<GoogleSheetSettings>
): Promise<GoogleSheetSettings> {
  const current = await getGoogleSheetSettings();
  const next: GoogleSheetSettings = {
    defaultUrl: patch.defaultUrl ?? current.defaultUrl,
    lastSyncedAt: patch.lastSyncedAt !== undefined ? patch.lastSyncedAt : current.lastSyncedAt,
  };
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseAdminClient();
    await supabase.from("app_settings").upsert({
      key: "google_sheet",
      value: {
        default_url: next.defaultUrl,
        last_synced_at: next.lastSyncedAt,
      },
    });
    return next;
  }
  const store = readLocalStore();
  store.settings.googleSheet = next;
  writeLocalStore(store);
  return next;
}

// ============================================================
// Dynamic Portfolio Statistics
// ============================================================
export function computePublicStats(projects: ProjectPublic[]): PortfolioStats {
  const industries = new Set(projects.map((p) => p.industryName).filter(Boolean));
  const productCategories = new Set(projects.map((p) => p.productType).filter(Boolean));
  const workingDemos = projects.filter(
    (p) => isWorkingStatus(p.status) && p.linkStatus !== "broken"
  ).length;
  return {
    totalProjects: projects.length,
    industriesCovered: industries.size,
    workingDemos,
    productCategories: productCategories.size,
  };
}

export function computeAdminStats(
  projects: ProjectAdmin[],
  enquiries: Enquiry[]
): PortfolioStats {
  const published = projects.filter((p) => p.published);
  const base = computePublicStats(published);
  return {
    ...base,
    totalProjects: projects.length,
    draftDescriptions: projects.filter((p) => p.isDescriptionDraft).length,
    brokenLinks: projects.filter((p) => p.linkStatus === "broken").length,
    unpublishedProjects: projects.filter((p) => !p.published).length,
    newEnquiries: enquiries.filter((e) => e.status === "new").length,
  };
}
