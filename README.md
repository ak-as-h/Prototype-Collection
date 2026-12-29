# ReachUs Prototype Library

A minimal, single-page internal directory displaying ReachUs software prototypes directly from a Google Spreadsheet.

Built with **React + Vite**, **TypeScript**, **Tailwind CSS**, **Lucide Icons**, and a server-side **Google Sheets** endpoint (`/api/prototypes`).

## Features

- Reads project name (`Demo Model`), `Industry`, `Product Type`, and `Live Link` directly from the configured Google Spreadsheet.
- Never exposes private Google credentials or internal employee columns (`Work Done By`) to the browser.
- Displays concise, verified descriptions (~20–24 words) sourced from each live application (with live metadata fallback for newly added rows).
- Clean responsive card grid: 3 columns on desktop, 2 on tablet, 1 on mobile, with bottom-aligned live links and **View Live Demo** buttons.

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Environment Variables (Optional)

| Variable | Required | Description |
| --- | --- | --- |
| `GOOGLE_SHEET_URL` | Optional | Defaults to the configured ReachUs Google Spreadsheet URL |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Optional | Single-line Service Account JSON for **private** Google Sheets (share the sheet with `client_email`) |
| `GOOGLE_SHEETS_API_KEY` | Optional | Google Sheets API v4 key for public sheets |

## Build & Vercel Deployment

```bash
npm run build
```

Deploy directly to Vercel from the repository root (`./`). Vercel automatically detects **Vite**, builds `dist/`, and serves `api/prototypes.ts` as a serverless function — **zero environment variables required** for the current public spreadsheet.
