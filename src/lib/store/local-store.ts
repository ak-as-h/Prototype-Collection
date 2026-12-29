import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  Enquiry,
  GoogleSheetSettings,
  ImportLog,
  Industry,
  ProjectAdmin,
} from "../types";
import { getDefaultGoogleSheetUrl } from "../utils";

export interface LocalStoreData {
  industries: Industry[];
  projects: ProjectAdmin[];
  enquiries: Enquiry[];
  importLogs: ImportLog[];
  settings: {
    googleSheet: GoogleSheetSettings;
  };
  bootstrapped: boolean;
}

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

function createEmptyStore(): LocalStoreData {
  return {
    industries: [],
    projects: [],
    enquiries: [],
    importLogs: [],
    settings: {
      googleSheet: {
        defaultUrl: getDefaultGoogleSheetUrl(),
        lastSyncedAt: null,
      },
    },
    bootstrapped: false,
  };
}

export function ensureDataDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function readLocalStore(): LocalStoreData {
  ensureDataDirs();
  if (!fs.existsSync(STORE_PATH)) {
    return createEmptyStore();
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      industries: Array.isArray(parsed.industries) ? parsed.industries : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
      importLogs: Array.isArray(parsed.importLogs) ? parsed.importLogs : [],
      settings: {
        googleSheet: {
          defaultUrl: parsed.settings?.googleSheet?.defaultUrl || getDefaultGoogleSheetUrl(),
          lastSyncedAt: parsed.settings?.googleSheet?.lastSyncedAt ?? null,
        },
      },
      bootstrapped: Boolean(parsed.bootstrapped),
    };
  } catch {
    return createEmptyStore();
  }
}

export function writeLocalStore(data: LocalStoreData): void {
  ensureDataDirs();
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpPath, STORE_PATH);
}

export function saveLocalUpload(buffer: Buffer, originalName: string): {
  filename: string;
  publicUrl: string;
} {
  ensureDataDirs();
  const ext = (path.extname(originalName) || ".png").toLowerCase().replace(/[^.a-z0-9]/g, "");
  const safeExt = [".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"].includes(ext) ? ext : ".png";
  const filename = `thumb-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  return {
    filename,
    publicUrl: `/api/uploads/${filename}`,
  };
}

export function readLocalUpload(filename: string): { buffer: Buffer; contentType: string } | null {
  const safeName = path.basename(filename);
  const fullPath = path.join(UPLOADS_DIR, safeName);
  if (!fs.existsSync(fullPath)) return null;
  const ext = path.extname(safeName).toLowerCase();
  const types: Record<string, string> = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
  };
  return {
    buffer: fs.readFileSync(fullPath),
    contentType: types[ext] || "application/octet-stream",
  };
}
