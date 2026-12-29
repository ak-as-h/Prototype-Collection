export type LinkStatus = "live" | "broken" | "redirected" | "unknown";

export type SourceType =
  | "google_sheet"
  | "xlsx"
  | "csv"
  | "docx"
  | "pdf"
  | "manual";

export type EnquiryStatus = "new" | "contacted" | "qualified" | "archived";

export interface Industry {
  id: string;
  name: string;
  slug: string;
  description: string;
  aliases: string[];
  icon: string;
  sortOrder: number;
  projectCount?: number;
  createdAt: string;
  updatedAt: string;
}

/** Public-facing project model — never contains internal developer info. */
export interface ProjectPublic {
  id: string;
  serialNo: number | null;
  name: string;
  slug: string;
  industryId: string | null;
  industryName: string;
  productType: string;
  status: string;
  liveUrl: string;
  thumbnailUrl: string;
  shortDescription: string;
  overview: string;
  businessProblems: string[];
  keyFunctionalities: string[];
  businessBenefits: string[];
  isDescriptionDraft: boolean;
  isVerified: boolean;
  published: boolean;
  linkStatus: LinkStatus;
  linkHttpStatus: number | null;
  linkCheckedAt: string | null;
  pageTitle: string;
  metaDescription: string;
  createdAt: string;
  updatedAt: string;
}

/** Admin project model — includes internal fields kept off the public showcase. */
export interface ProjectAdmin extends ProjectPublic {
  normalizedName: string;
  normalizedUrl: string;
  thumbnailStoragePath: string;
  workDoneBy: string;
  sourceType: SourceType;
  sourceRef: string;
  rawIndustry: string;
  internalNotes: string;
}

export interface PortfolioStats {
  totalProjects: number;
  industriesCovered: number;
  workingDemos: number;
  productCategories: number;
  draftDescriptions?: number;
  brokenLinks?: number;
  unpublishedProjects?: number;
  newEnquiries?: number;
}

export interface Enquiry {
  id: string;
  fullName: string;
  companyName: string;
  email: string;
  phone: string;
  projectId: string | null;
  interestedProject: string;
  industry: string;
  requirements: string;
  status: EnquiryStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ImportLog {
  id: string;
  sourceType: SourceType;
  sourceName: string;
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  importedBy: string;
  createdAt: string;
}

export interface ImportPreviewRow {
  tempId: string;
  selected: boolean;
  serialNo: number | null;
  name: string;
  industryRaw: string;
  industryName: string;
  productType: string;
  status: string;
  liveUrl: string;
  workDoneBy: string;
  shortDescription: string;
  overview: string;
  isDescriptionDraft: boolean;
  pageTitle: string;
  metaDescription: string;
  thumbnailUrl: string;
  linkStatus: LinkStatus;
  linkHttpStatus: number | null;
  duplicateMatch: {
    projectId: string;
    projectName: string;
    reason: "name" | "url" | "both";
  } | null;
  warnings: string[];
}

export interface GoogleSheetSettings {
  defaultUrl: string;
  lastSyncedAt: string | null;
}

export interface AdminUser {
  id: string;
  email: string;
  role: "admin";
  authMode: "supabase" | "local";
}

export type StorageBackend = "supabase" | "local";
