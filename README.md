# ReachUs Prototype Showcase

A standalone, production-ready web application for showcasing and managing ReachUs software prototypes and business automation solutions across industries.

Built with **Next.js (App Router + TypeScript)**, **Tailwind CSS**, **Shadcn UI**, **Lucide Icons**, **Supabase**, **SheetJS**, **Mammoth.js**, **unpdf (PDF.js)**, and the **Google Sheets API**.

---

## Features

### Public Showcase (`/`)
- **Minimal, product-grade interface** with ReachUs branding, clean typography (`Inter` + `Plus Jakarta Sans`), subtle borders, and responsive 3 / 2 / 1 card grid (desktop / tablet / mobile).
- **Dynamic portfolio statistics** calculated from imported data: Total Projects, Industries Covered, Working Demonstrations, and Product Categories.
- **Instant client-side filtering** across Search, normalized Industry categories (with dynamic pill selector), Product Type, and Project Status.
- **Smart project previews**: displays uploaded thumbnails, verified `og:image`, or automatic live website screenshots, falling back cleanly to bespoke industry-specific visual preview cards.
- **Broken-link indicators** derived from live URL health checks.
- **Strict public privacy**: internal employee names (`Work Done By`), source references, and internal notes are never exposed on the public showcase or public API responses.

### Individual Project Details (`/projects/[slug]`)
- Dynamic SEO metadata (`generateMetadata` + OpenGraph).
- Large live preview, industry, product type, status, live demo link (`target="_blank"`), and link verification badge.
- Project overview, verified business problems addressed, key functionalities, and potential business benefits.
- **Request a Similar Solution** button opening a validated enquiry modal pre-populated with the selected project and industry.
- **Related Projects** from the same normalized industry.

### Secure Admin Panel (`/admin` & `/admin/login`)
- Protected by **Supabase Auth** (checking `app_metadata.role === 'admin'`, never user-editable `user_metadata`) or local environment credentials when running without Supabase.
- **Overview**: KPI summary (including draft descriptions awaiting approval, broken links, and new enquiries), bulk live-link verification, and import logs.
- **Project Management**: Add, edit, delete, publish/unpublish, approve draft descriptions, upload or replace thumbnails, verify live links, and view internal `Work Done By` metadata.
- **Document & Google Sheets Importer**:
  - Upload **Excel (`.xlsx`, `.xls`)**, **CSV (`.csv`)**, **Word (`.docx`)**, and **PDF (`.pdf`)** files.
  - Import directly from a **Google Sheets URL** (supports both public/shared sheets and authenticated private sheets via Service Account or one-time OAuth token).
  - **Editable Preview Before Import**: review and correct extracted fields before committing.
  - **Duplicate Detection & Upsert**: matches by normalized project name and normalized live URL so re-uploading updated spreadsheets updates existing rows instead of creating duplicates (while preserving admin-approved descriptions and custom thumbnails).
- **Industry Management**: Create, edit, and delete canonical industry categories and normalization aliases (e.g., `HealthCare` → `Healthcare`, `Real-estate` → `Real Estate`, `Accomodation` → `Hospitality`).
- **Customer Enquiries**: View, search, filter by status (`new`, `contacted`, `qualified`, `archived`), add internal follow-up notes, and delete enquiries.
- **Settings**: Configure default Google Sheet URL and inspect integration status.

---

## Initial Data Source

The application is pre-configured (via `INITIAL_GOOGLE_SHEET_URL`) to dynamically read from the ReachUs Google Spreadsheet:

```
https://docs.google.com/spreadsheets/d/11YOs7Xf9ruMv656Iw2Vj5LIazznJ52L1AGDH5qpK7l4/edit?usp=sharing
```

No project records are hardcoded in the application source code.

---

## Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Review the variables:

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | For Supabase mode | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For Supabase mode | Supabase publishable / anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | For Supabase mode (server-only) | Server-side admin operations & storage uploads (**never prefix with `NEXT_PUBLIC_`**) |
| `INITIAL_GOOGLE_SHEET_URL` | Recommended | Default Google Spreadsheet URL for initial import and refreshes |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Optional | Single-line Google Service Account JSON for automated access to **private** Google Sheets |
| `GOOGLE_SHEETS_API_KEY` | Optional | Google Sheets API v4 key for public sheets |
| `ADMIN_EMAIL` | Local mode only | Admin login email when Supabase is not configured |
| `ADMIN_PASSWORD` | Local mode only | Admin login password when Supabase is not configured |
| `SESSION_SECRET` | Local mode only | Secret (16+ chars) for signing HttpOnly local admin cookies |
| `SCREENSHOT_PROVIDER` | Optional | `thumio` (default), `microlink`, or `none` |
| `SCREENSHOT_API_URL` | Optional | Custom screenshot URL template containing `{url}` |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical base URL for SEO metadata |

### 3. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- **Without Supabase configured (Local Preview Mode)**: On first request, the app automatically imports all rows from `INITIAL_GOOGLE_SHEET_URL`, checks live demo availability, normalizes industry names, and saves state under `.data/store.json` (gitignored).
- **Admin Login**: Visit [http://localhost:3000/admin](http://localhost:3000/admin) after setting either Supabase Auth or `ADMIN_EMAIL`/`ADMIN_PASSWORD` in `.env.local`.

---

## Supabase Database & Storage Setup

### 1. Apply the Schema Migration

Open your Supabase project **SQL Editor** (or use the Supabase CLI) and run:

- [`supabase/migrations/20261229000001_initial_schema.sql`](./supabase/migrations/20261229000001_initial_schema.sql)

This creates:
- `public.industries` — normalized canonical categories
- `public.projects` — public showcase records
- `public.project_internal` — admin-only internal metadata (`work_done_by`, `source_type`, `source_ref`, `internal_notes`), isolated from public reads via RLS
- `public.enquiries` — public insert (validated) and admin-only read/update/delete
- `public.import_logs` and `public.app_settings` — admin-only
- `project-thumbnails` Storage bucket with public read and admin-only insert/update/delete policies

All RLS policies enforce admin authorization using `auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'`.

### 2. Seed from the Live Google Spreadsheet

Generate `supabase/seed.sql` dynamically from the spreadsheet:

```bash
npm run seed:generate
```

Then run `supabase/seed.sql` in the Supabase SQL Editor (or import directly from the Admin Panel after logging in).

### 3. Create an Administrator User

1. In Supabase Dashboard → **Authentication → Users**, create your admin user (email + strong password).
2. In the **SQL Editor**, grant the `admin` role in `raw_app_meta_data` (NOT `user_metadata`):

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
where email = 'your-admin@company.com';
```

3. Sign out and back in at `/admin/login` so the updated JWT claim is issued.

---

## Private Google Sheets Authentication

To import from private Google Spreadsheets without making them public:

- **Option A — Service Account (Recommended for recurring imports)**:
  1. Create a Google Cloud Service Account with the **Google Sheets API** enabled.
  2. Download its JSON key and paste it as a single line into `GOOGLE_SERVICE_ACCOUNT_JSON`.
  3. Share the private Google Sheet (Viewer access) with the service account's `client_email`.
  4. The Admin Panel displays the active service account email under **Import Data** and **Settings**.
- **Option B — One-time OAuth Access Token**:
  1. In **Admin Panel → Import Data → Import from Google Sheets**, paste a short-lived Google OAuth access token with `https://www.googleapis.com/auth/spreadsheets.readonly` scope.
  2. The token is used server-side for that request only and is never stored or logged.

---

## Build & Verification

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```

---

## Deployment (GitHub & Vercel)

### 1. Push to GitHub

```bash
git add .
git commit -m "Build ReachUs Prototype Showcase portal"
git remote add origin https://github.com/<your-org>/reachus-prototype-showcase.git
git branch -M main
git push -u origin main
```

*(Ensure `.env.local` and `.data/` remain gitignored.)*

### 2. Deploy to Vercel

1. Import the GitHub repository in [Vercel](https://vercel.com/new).
2. Framework Preset: **Next.js** (root directory `./`).
3. Add the required Environment Variables from `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `INITIAL_GOOGLE_SHEET_URL`
   - `NEXT_PUBLIC_SITE_URL` (your production Vercel domain)
   - Optional: `GOOGLE_SERVICE_ACCOUNT_JSON`, `GOOGLE_SHEETS_API_KEY`, `SCREENSHOT_PROVIDER`, `SCREENSHOT_API_URL`
4. Click **Deploy**.
5. Once live, open `/admin/login`, sign in with your Supabase admin account, and verify your portfolio, live links, and enquiries.

> **Important for Vercel Production**: Always configure Supabase for persistent cloud storage on Vercel, since serverless function filesystems are ephemeral.
