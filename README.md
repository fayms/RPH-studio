# RPH Studio — Self-Hosted Edition

A self-hosted daily lesson plan (*Rancangan Pengajaran Harian* / RPH) dashboard designed for **Malaysian KPM secondary school teachers** (Tingkatan 1–5, bilingual **EN / BM**).

Runs **local-first** with zero login wall, zero cloud billing, and full offline-capable storage (`data/rph-studio.json`). Optional AI features use your own free-tier **Gemini API key**, and Google Workspace export (Docs, Sheets, Gmail) is completely optional.

---

## Features

- **Local-First Library & Backups:** All RPHs, school profile, weekly batches, and uploaded extracts are stored atomically in `./data/rph-studio.json`. Built-in JSON **Backup / Restore** and **CSV / Excel** tracker exports.
- **KPM Secondary Format (EN & BM):** 21-field generator covering Form 1–5, auto-derived day from date, SK/SP, SMART objectives, success criteria, timed Pre-Lesson / Lesson Delivery / Post-Lesson stages, BBM, EMK, PAK-21, KBAT/HOTS, and differentiation.
- **Duplicate & Adapt:** Clone any RPH for another class/date/proficiency level (`remedial`, `intermediate`, `advanced`), with optional AI differentiation.
- **PBD Mastery & Reflection Tracker:** Attendance + TP1–TP6 counters with live mastery bar and one-click **EN / BM formal reflection auto-fill**.
- **Weekly Batch Packs:** Bundle lessons with a custom pack title, reorder, print a combined **A4 PDF pack** (with summary cover page + signature blocks), or export a single **Word (`.doc`)** or **CSV** file.
- **Free-Tier Gemini AI (Optional):** Structured RPH generation, DSKP/RPT/textbook file extraction (PDF, DOCX, XLSX, PPTX, images, TXT), document Q&A, image-based textbook matching, and web-grounded curriculum briefs (`gemini-2.5-flash`).
- **Optional Google Workspace Sync:** Connect Google Docs, Sheets, and Gmail Drafts via `.env` (OAuth token held strictly in JS memory, never in `localStorage`).

---

## Quick Start (Clone & Run)

```bash
git clone https://github.com/fayms/RPH-studio.git
cd RPH-studio
```

### Windows One-Click

1. Double-click **`start-rph-studio.bat`** (or run `npm install && npm run build && npm start` in a terminal).
2. On first run, the launcher copies `.env.example` to `.env`, builds the app, and opens `http://localhost:3000`.
3. *(Optional)* Add a free Gemini API key to `.env` to enable AI features:
   - Get a free key at <https://aistudio.google.com/apikey>
   - Edit `.env` and set `GEMINI_API_KEY=your_key_here`
   - Restart the server.

### Development Mode

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Changes to `src/` hot-reload automatically.

---

## Self-Hosting with Docker

1. Copy `.env.example` to `.env` and optionally fill in `GEMINI_API_KEY`.
2. Build and start:

```bash
docker compose up -d --build
```

3. Open `http://localhost:3000` (or `http://<server-ip>:3000` on your local network).
4. Your data persists on the host inside `./data/rph-studio.json`.

---

## Accessing from a Phone or Tablet (Same Wi-Fi)

When the server starts, it prints your **LAN URL** (for example `http://192.168.1.42:3000`). Open that URL from any phone, tablet, or laptop on the same Wi-Fi network. (If blocked by Windows Firewall, allow inbound TCP port `3000` on Private networks.)

---

## Backups & Data Safety

- Your entire database lives in **`./data/rph-studio.json`**.
- You can download a timestamped backup anytime from **Dashboard → Backup JSON** and restore it via **Dashboard → Restore**.
- Writes use a serialized queue and atomic temp-file rename (`.tmp` → `.json`) to prevent corruption.

---

## Optional: Enable Google Workspace Sync (Docs / Sheets / Gmail)

1. Create an OAuth 2.0 Web Client ID in [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Add `http://localhost:3000` to **Authorized JavaScript origins**.
3. Enable the **Google Drive API**, **Google Docs API**, **Google Sheets API**, and **Gmail API**.
4. Set `VITE_GOOGLE_CLIENT_ID` in `.env`, then run `npm run build && npm start` (or rebuild your Docker container).

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start dev server with Vite middleware & hot reload |
| `npm run build` | Build production frontend into `dist/` |
| `npm start` | Run production server on `PORT` (default `3000`) |
| `npm run typecheck` | Run TypeScript type checking |
| `npm test` | Run unit tests for RPH utilities and `LocalStore` |
