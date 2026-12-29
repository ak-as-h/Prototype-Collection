import { JWT } from "google-auth-library";
import { extractSheetGid, extractSpreadsheetId } from "../utils";

export interface GoogleSheetFetchResult {
  title: string;
  headers: string[];
  rows: string[][];
  authMethod: "oauth_token" | "service_account" | "api_key" | "public_csv";
  sheetUrl: string;
}

function parseCsvText(text: string): string[][] {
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

async function getServiceAccountAccessToken(): Promise<{ token: string; email: string } | null> {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw || !raw.trim()) return null;

  try {
    const credentials = JSON.parse(raw);
    if (!credentials.client_email || !credentials.private_key) {
      throw new Error("Service account JSON must contain client_email and private_key.");
    }
    const client = new JWT({
      email: credentials.client_email,
      key: String(credentials.private_key).replace(/\\n/g, "\n"),
      scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
    });
    const tokenRes = await client.getAccessToken();
    if (!tokenRes.token) return null;
    return { token: tokenRes.token, email: credentials.client_email };
  } catch (err) {
    throw new Error(
      `Invalid GOOGLE_SERVICE_ACCOUNT_JSON configuration: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

async function fetchViaSheetsApi(opts: {
  spreadsheetId: string;
  gid: string | null;
  sheetUrl: string;
  range?: string;
  bearerToken?: string;
  apiKey?: string;
  authMethod: "oauth_token" | "service_account" | "api_key";
}): Promise<GoogleSheetFetchResult> {
  const { spreadsheetId, gid, sheetUrl, range, bearerToken, apiKey, authMethod } = opts;
  const headers: Record<string, string> = {};
  if (bearerToken) headers.Authorization = `Bearer ${bearerToken}`;
  const keyParam = apiKey ? `?key=${encodeURIComponent(apiKey)}` : "";

  const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}${keyParam}${keyParam ? "&" : "?"}fields=properties.title,sheets(properties(sheetId,title))`;
  const metaRes = await fetch(metaUrl, { headers });
  if (!metaRes.ok) {
    const errBody = await metaRes.text().catch(() => "");
    if (metaRes.status === 401 || metaRes.status === 403) {
      throw new Error(
        `Access denied to Google Sheet (${metaRes.status}). Make sure the sheet is shared with your configured service account email or supply a valid Google OAuth access token with spreadsheets.readonly scope.`
      );
    }
    throw new Error(`Google Sheets API metadata request failed (${metaRes.status}): ${errBody.slice(0, 200)}`);
  }

  const meta = await metaRes.json();
  const title: string = meta?.properties?.title || "Google Sheet";
  const sheets: Array<{ properties: { sheetId: number; title: string } }> = meta?.sheets || [];
  let targetSheetTitle = sheets[0]?.properties?.title || "Sheet1";
  if (gid) {
    const match = sheets.find((s) => String(s.properties.sheetId) === String(gid));
    if (match) targetSheetTitle = match.properties.title;
  }

  const valueRange = range && range.trim() ? range.trim() : `'${targetSheetTitle.replace(/'/g, "''")}'!A1:Z2000`;
  const valuesUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(valueRange)}${keyParam}`;
  const valuesRes = await fetch(valuesUrl, { headers });
  if (!valuesRes.ok) {
    const errBody = await valuesRes.text().catch(() => "");
    throw new Error(`Google Sheets API values request failed (${valuesRes.status}): ${errBody.slice(0, 200)}`);
  }

  const data = await valuesRes.json();
  const grid: string[][] = Array.isArray(data?.values)
    ? data.values.map((r: unknown[]) => r.map((c) => String(c ?? "").trim())).filter((r: string[]) => r.some(Boolean))
    : [];

  if (grid.length < 2) {
    throw new Error("The selected Google Sheet tab does not contain header and data rows.");
  }

  return {
    title,
    headers: grid[0],
    rows: grid.slice(1),
    authMethod,
    sheetUrl,
  };
}

export async function fetchGoogleSheetData(options: {
  sheetUrl: string;
  oauthAccessToken?: string;
  range?: string;
}): Promise<GoogleSheetFetchResult> {
  const spreadsheetId = extractSpreadsheetId(options.sheetUrl);
  if (!spreadsheetId) {
    throw new Error(
      "Please provide a valid Google Sheets URL (e.g., https://docs.google.com/spreadsheets/d/<ID>/edit)."
    );
  }
  const gid = extractSheetGid(options.sheetUrl);

  // 1. User-provided one-time OAuth token (highest priority for private sheets)
  if (options.oauthAccessToken && options.oauthAccessToken.trim()) {
    return fetchViaSheetsApi({
      spreadsheetId,
      gid,
      sheetUrl: options.sheetUrl,
      range: options.range,
      bearerToken: options.oauthAccessToken.trim(),
      authMethod: "oauth_token",
    });
  }

  // 2. Server-side Service Account JWT (for automated private sheet access)
  const sa = await getServiceAccountAccessToken();
  if (sa) {
    try {
      return await fetchViaSheetsApi({
        spreadsheetId,
        gid,
        sheetUrl: options.sheetUrl,
        range: options.range,
        bearerToken: sa.token,
        authMethod: "service_account",
      });
    } catch (err) {
      // If sheet wasn't shared with SA, still try public CSV export as fallback
      const message = err instanceof Error ? err.message : String(err);
      if (!message.includes("Access denied")) throw err;
    }
  }

  // 3. Google Sheets API Key (for public sheets when key is configured)
  const apiKey = process.env.GOOGLE_SHEETS_API_KEY?.trim();
  if (apiKey) {
    try {
      return await fetchViaSheetsApi({
        spreadsheetId,
        gid,
        sheetUrl: options.sheetUrl,
        range: options.range,
        apiKey,
        authMethod: "api_key",
      });
    } catch {
      // Fallback to public CSV export below
    }
  }

  // 4. Public CSV export (works zero-config for shared/public Google Sheets)
  const csvUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv${gid ? `&gid=${encodeURIComponent(gid)}` : ""}`;
  const res = await fetch(csvUrl, {
    redirect: "follow",
    headers: { "User-Agent": "ReachUs-Prototype-Showcase/1.0" },
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      throw new Error(
        "Unable to read this Google Sheet without authentication. For private spreadsheets, configure GOOGLE_SERVICE_ACCOUNT_JSON on the server (and share the sheet with the service account email) or enter a temporary Google OAuth access token below."
      );
    }
    throw new Error(`Failed to export Google Sheet CSV (HTTP ${res.status}).`);
  }

  const contentType = res.headers.get("content-type") || "";
  const text = await res.text();
  if (contentType.includes("text/html") || text.trim().startsWith("<!DOCTYPE html")) {
    throw new Error(
      "This Google Sheet requires authentication. Share the sheet with your configured service account email or paste a temporary Google OAuth access token to import it privately."
    );
  }

  const grid = parseCsvText(text);
  if (grid.length < 2) {
    throw new Error("The Google Sheet appears to be empty or missing a header row.");
  }

  return {
    title: `Google Sheet (${spreadsheetId.slice(0, 8)}…)`,
    headers: grid[0],
    rows: grid.slice(1),
    authMethod: "public_csv",
    sheetUrl: options.sheetUrl,
  };
}

export function getGoogleAuthStatus(): {
  serviceAccountConfigured: boolean;
  serviceAccountEmail: string | null;
  apiKeyConfigured: boolean;
} {
  let serviceAccountEmail: string | null = null;
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (raw && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed.client_email === "string") {
        serviceAccountEmail = parsed.client_email;
      }
    } catch {
      serviceAccountEmail = null;
    }
  }
  return {
    serviceAccountConfigured: Boolean(serviceAccountEmail),
    serviceAccountEmail,
    apiKeyConfigured: Boolean(process.env.GOOGLE_SHEETS_API_KEY?.trim()),
  };
}
