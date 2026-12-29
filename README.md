# RythuVaani (రైతువాణి)

Zero-PII Telugu, Tenglish, and English voice preparation assistant for Andhra Pradesh farmers, helping them check scheme readiness and generate an ordered **RSK (Rythu Seva Kendra) Counter Pass**.

---

## Key Features
- **Existing Frontend Preserved**: React 19, TypeScript, Vite 8, and Tailwind CSS v4.
- **Sequential Voice Workflow** (`POST /api/voice-turn`):
  1. Records farmer audio in the browser (`MediaRecorder`).
  2. Transcribes speech via **Sarvam AI Speech-to-Text** (`saaras:v4`).
  3. Masks Aadhaar, phone numbers, bank accounts, and OTPs via the **Zero-PII Guard** (`server/utils/piiGuard.ts`).
  4. Generates grounded Telugu, Tenglish, and English responses + RSK Counter Pass updates via **Google Gemini** (`gemini-2.5-flash`).
  5. Synthesizes spoken audio via **Sarvam AI Text-to-Speech** (`bulbul:v3`).
- **Privacy & Grounding**: Never asks for or stores Aadhaar, bank accounts, or OTPs; scheme rules are grounded in `server/data/schemes.ts`.
- **Vercel-Ready**: Supports local Express + Vite development (`server.ts`) and Vercel Serverless Functions (`api/index.ts`).

---

## Prerequisites
- **Node.js** (v20 or newer recommended)
- **Sarvam AI API Key** (`SARVAM_API_KEY`)
- **Google Gemini API Key** (`GEMINI_API_KEY`)

---

## Installation & Running Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```
   *(If PowerShell blocks `npm`, run `npm.cmd install` or use Command Prompt.)*

2. **Configure environment variables**:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Add your server-side API keys inside `.env` (never prefix them with `VITE_`):
   ```env
   SARVAM_API_KEY=your_sarvam_api_key
   GEMINI_API_KEY=your_gemini_api_key
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open **`http://localhost:3000`** in your browser.

4. **Using Live AI Mode in the UI**:
   - By default, the frontend starts in **Demo (Mock)** mode (`MOCK_MODE = true` in `src/hooks/useVoiceAgent.ts`).
   - To test the live Sarvam + Gemini backend, click **AGENT TRACE** in the top bar and switch **Voice Source** from **Demo (Mock)** to **Live (Backend)**.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Express backend + Vite frontend on `http://localhost:3000` |
| `npm run build` | Builds the frontend into `dist/` |
| `npm run start` | Serves the production `dist/` build and `/api/*` routes |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |

---

## Backend API Endpoints

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Health check returning `{ status: "ok", service: "rythuvaani" }` |
| `/api/voice/transcribe` | `POST` | Transcribes uploaded audio (`multipart/form-data`, field `audio`) via Sarvam STT |
| `/api/voice/synthesize` | `POST` | Converts `{ text, language }` JSON into base64 WAV audio via Sarvam TTS |
| `/api/chat` | `POST` | Processes `{ message, language, history, currentProfile }` via Gemini + Sarvam TTS |
| `/api/voice-turn` | `POST` | Full sequential voice pipeline (Sarvam STT → Zero-PII Guard → Gemini → Sarvam TTS) |
