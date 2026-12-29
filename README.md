# ReachUs Prototype Showcase

A web application for showcasing and managing ReachUs software prototypes across industries, backed directly by Google Sheets and local JSON persistence (no external database required).

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `INITIAL_GOOGLE_SHEET_URL` | Default Google Spreadsheet URL for initial import and refreshes |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Optional single-line Service Account JSON for private Google Sheets |
| `GOOGLE_SHEETS_API_KEY` | Optional Google Sheets API v4 key for public sheets |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `SESSION_SECRET` | Credentials and signing secret for `/admin/login` |
| `SCREENSHOT_PROVIDER` | `thumio` (default), `microlink`, or `none` |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for SEO metadata |

## Standalone Minimal Library

For the ultra-minimal, read-only prototype directory with no admin panel, see [`reachus-prototype-library/`](./reachus-prototype-library).

## Build

```bash
npx tsc --noEmit
npm run lint
npm run build
```
