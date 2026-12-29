# RythuVaani (రైతువాణి) — Project Analysis Report

Welcome! This report explains everything inside your existing **RythuVaani** project in simple, beginner-friendly language. **No code has been changed**—this is a complete inspection of what you already have and what is needed next to connect **Sarvam AI**, **Google Gemini**, and **Vercel**.

---

## 1. Existing Project Structure

Your project already has a clean, well-organized frontend **plus** a starter backend file (`server.ts`). Here is what each folder and file does:

### Root Files
- **`package.json`** — The project's "control panel." It lists installed libraries and the commands to run or build the app.
- **`server.ts`** — A starter backend server (using Express) that currently serves the frontend in development and has a partial `/api/chat` route plus a placeholder `/api/voice-turn` route.
- **`vite.config.ts`** — Configuration for **Vite** (the tool that bundles and serves your React frontend).
- **`tsconfig.json`** — Configuration for **TypeScript** (adds type-checking to catch bugs early).
- **`vercel.json`** — Routing rules for deploying to **Vercel** (tells Vercel to send `/api/*` requests to your API and everything else to `index.html`).
- **`.env.example`** — A template showing which secret API keys are needed (`SARVAM_API_KEY` and `GEMINI_API_KEY`).
- **`index.html`** — The single HTML page that loads Google Fonts (`Space Grotesk`, `Noto Sans Telugu`, `Material Symbols Outlined`) and mounts your React app.
- **`metadata.json`** — App metadata requesting `microphone` permission and server-side Gemini capability.

### `src/` (Frontend Source Code)
- **`src/main.tsx`** — Starts the React app inside `index.html`.
- **`src/App.tsx`** — The main screen controller. Manages the Intro Splash, Top Navigation Bar, Voice Stage, Live Captions, Text Input, RSK Counter Pass, Mobile Bottom Tabs, and Agent Trace Drawer.
- **`src/index.css`** — Your custom visual theme (dark atmospheric gold-spatial background, typography, animations, and print styles).
- **`src/types.ts`** — TypeScript definitions for farmer profiles, voice states (`idle`, `listening`, `thinking`, `speaking`), language modes (`te`, `tenglish`, `en`), and backend API responses.
- **`src/components/`**:
  - `IntroSplash.tsx` — Screen 1: The welcoming "TAP TO ENTER" screen.
  - `VoiceOrb.tsx` — The animated champagne-gold orbital microphone/speaker button.
  - `RskCounterPassSection.tsx` — The RSK Counter Pass summary, 6-item farmer snapshot, 3-step visit sequencer, matched schemes, QR code, WhatsApp share, and Print button.
  - `FullScreenPass.tsx` — Full-screen, print-ready RSK Counter Pass overlay with Telugu instructions, document checklist, English summary, and QR code.
  - `AgentTraceDrawer.tsx` — Slide-over side panel with two tabs: **Live Trace** (Demo vs. Live switch, Zero-PII status, voice state tester, JSON state) and **Schemes** (the 4 Andhra Pradesh scheme rules).
  - `QrCodeSvg.tsx`, `BrandMark.tsx`, `AmbientDust.tsx` — Visual helpers for QR codes, the sprout logo, and floating background dust particles.
- **`src/data/presets.ts`** — Contains `SCHEME_RULES` (4 AP agriculture schemes) and `FARMER_PRESETS` (3 sample farmer profiles: Ramaiah, Lakshmi, Venkateswarlu).
- **`src/hooks/useVoiceAgent.ts`** — The "brain" of the frontend voice experience. Handles microphone recording (`MediaRecorder`), live audio volume visualization (`AudioContext` + `AnalyserNode`), switching between **Demo (Mock)** and **Live (Backend)** modes, and sending requests to `/api/voice-turn` and `/api/chat`.
- **`src/utils/`**:
  - `piiGuard.ts` — Client-side **Zero-PII Guard** that automatically masks Aadhaar-like 12-digit numbers, 10-digit Indian phone numbers, 9–18 digit bank account numbers, and OTPs before displaying or sending them.
  - `entityExtractor.ts` — Lightweight keyword detector that updates the farmer's RSK Counter Pass snapshot from text.
  - `speech.ts` — Uses the browser's built-in `speechSynthesis` as a fallback voice when the backend isn't returning Sarvam audio.
  - `share.ts` — Formats the RSK Counter Pass into a WhatsApp message and QR code payload.

---

## 2. Frontend Technology

| Layer | Technology Used |
| :--- | :--- |
| **Framework** | React `19.0.1` |
| **Language** | TypeScript (`~7.0.2`) |
| **Build Tool** | Vite (`8.3.0`) + `@vitejs/plugin-react` |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`) + custom CSS in `src/index.css` |
| **Icons & QR** | `lucide-react`, Google Material Symbols, `qrcode` |

---

## 3. How to Run the Frontend

1. **Install dependencies** (if not already installed):
   ```bash
   npm install
   ```
2. **Create a `.env` file** in the project root (copy `.env.example`) and add your secret keys:
   ```env
   SARVAM_API_KEY=your_sarvam_key_here
   GEMINI_API_KEY=your_gemini_key_here
   ```
3. **Run the development server**:
   ```bash
   npm run dev
   ```
   This runs `tsx server.ts`, which starts the app at **`http://localhost:3000`**.

> **Windows Tip:** If PowerShell blocks `npm` or `npx` with an "execution policy" error, run the commands in **Command Prompt (`cmd`)** or use `npm.cmd run dev`.

### Other Available Scripts in `package.json`
- `npm run build` — Builds the optimized frontend into the `dist/` folder.
- `npm run start` — Runs `node server.ts` to serve the built `dist/` folder and API routes.
- `npm run preview` — Previews the `dist/` folder (frontend only, without API routes).
- `npm run lint` — Checks TypeScript types (`tsc --noEmit`).

---

## 4. Existing UI Functionality

Your UI is **already complete and interactive**. Here is every control currently in the app:

- **Intro Splash (`IntroSplash.tsx`)**:
  - `TAP TO ENTER` button — Enters the main voice workspace.
- **Top Navigation Bar (`App.tsx`)**:
  - `RYTHUVAANI` logo — Returns to the Intro Splash and stops any playing audio.
  - `VOICE`, `COUNTER PASS`, `SCHEMES`, `TRACE` — Desktop navigation links to scroll or open overlays.
  - Language Selector (`తెలుగు`, `Tenglish`, `English`) — Switches the displayed captions and guidance between Telugu script, Tenglish (Romanized Telugu), and English.
  - `ZERO-PII` badge — Indicates active privacy protection.
  - `AGENT TRACE` button — Opens the side drawer.
- **Voice Stage (`App.tsx` & `VoiceOrb.tsx`)**:
  - **Voice Orb** — Large central button showing `idle`, `listening`, `thinking`, and `speaking` animations.
  - **Mute / Unmute** button — Mutes/unmutes voice playback.
  - **Tap to Speak (`మాట్లాడండి`)** pill button — Starts/stops microphone recording (in Live mode) or toggles demo state (in Demo mode).
  - **Replay** button — Replays the AI's last spoken response.
  - **Show/Hide English Subtitles** toggle — Shows English translations under Telugu/Tenglish captions.
  - **Text Input Form (`#gold-text-input`) + Send button** — Backup way to type questions in Telugu, Tenglish, or English.
  - **3 Farmer Preset Chips** — Quickly loads 3 sample farmer scenarios (`Ramaiah • Tenant`, etc.).
- **RSK Counter Pass & Full-Screen Pass (`RskCounterPassSection.tsx`, `FullScreenPass.tsx`)**:
  - **Farmer Snapshot Grid** — 6 key-value status items (Village, Land, Crop, Land Proof, Bank Link, e-KYC).
  - **Ordered Visit Sequencer** — 3 numbered steps (`01`, `02`, `03`) showing which office to visit first.
  - **Matched Schemes Strip** — Clicking any scheme name expands its summary, official portal, and helpline (`155251`).
  - **QR Code & Full-Screen Pass button** — Opens the printable full-screen pass.
  - **WhatsApp** link & **Print** button — Shares pass details on WhatsApp or prints the pass.
- **Mobile Bottom Bar (`< 640px`)**:
  - 2 tabs: `Voice • మాట్లాడండి` and `Pass • పాస్`.
- **Agent Trace & Rules Drawer (`AgentTraceDrawer.tsx`)**:
  - **Voice Source Toggle**: `Demo (Mock)` vs. `Live (Backend)`.
  - **Voice State Test Buttons**: `Idle`, `Listening`, `Speaking`.
  - **Schemes Tab**: Displays the 4 AP agriculture schemes.

### What Uses Dummy Data or Is Currently Nonfunctional?
1. **Default Mode is `MOCK_MODE = true`** (in `src/hooks/useVoiceAgent.ts`). By default, the app uses local `FARMER_PRESETS` and hardcoded keyword-matching replies instead of calling a real AI backend.
2. **`POST /api/voice-turn` is a Stub (`HTTP 501`)**: If you switch to `Live (Backend)` in the Agent Trace drawer and tap the mic, the frontend records your audio and sends it to `/api/voice-turn`, which currently returns a `501` placeholder error because **Sarvam STT + Gemini + Sarvam TTS** are not wired up yet.
3. **`POST /api/chat` Has No Voice Output**: The text endpoint `/api/chat` already calls Gemini, **but** it returns `audioBase64: ''` (empty), so it falls back to the robotic browser voice instead of Sarvam TTS. Also, it currently uses `model: 'gemini-helium'`, which may need to be updated to a standard Gemini API model (such as `gemini-2.5-flash`) for standard API keys.
4. **Firebase**: **Not configured anywhere** in the project.

---

## 5. Existing API Integrations & Firebase Status

- **Google Gemini (`@google/genai`)**: Partially integrated in `server.ts` inside `POST /api/chat`.
- **Sarvam AI**: **Not integrated yet** (only documented in `.env.example` and comments in `server.ts`).
- **Firebase**: **Not configured** (no Firebase packages, config, or database calls exist). Per your requirements, Firebase should only be added if you actually need to store non-PII app data (for example, storing official scheme rules or anonymous non-PII pass analytics). It is **not** required just to run the voice agent.

---

## 6. Required Backend Functionality

To make **Live (Backend)** mode work end-to-end for Andhra Pradesh farmers, the backend needs to:

1. **Receive Farmer Audio (`POST /api/voice-turn`)**:
   - Accept `multipart/form-data` containing the recorded `audio` file (`webm`, `ogg`, or `mp4`) and conversation `history`.
2. **Speech-to-Text via Sarvam AI**:
   - Send the audio to Sarvam AI's Speech-to-Text API (`te-IN` / multilingual) to get the farmer's spoken words as text.
3. **Server-Side Zero-PII Guard**:
   - Run `redactServerPII()` on the transcript *before* sending anything to Gemini, ensuring Aadhaar, bank accounts, phone numbers, and OTPs are never processed or stored.
4. **Grounded Conversation Intelligence via Google Gemini**:
   - Send the sanitized transcript, conversation history, current farmer profile, and **approved AP scheme rules** (`SCHEME_RULES`) to Gemini.
   - Instruct Gemini to **never invent** scheme eligibility or benefits and to reply in **all three modes**: `te` (Telugu), `tenglish` (Romanized Telugu), and `en` (English), along with updated RSK Counter Pass fields.
5. **Text-to-Speech via Sarvam AI**:
   - Send the Telugu reply (or English reply when English mode is selected) to Sarvam AI's Text-to-Speech API (`bulbul` voice model) to generate natural audio (`audioBase64` + `audioMimeType`).
   - Also wire Sarvam TTS into `POST /api/chat` so typed questions get natural spoken audio back too.

---

## 7. Required API Endpoints

Your frontend (`src/hooks/useVoiceAgent.ts`) already expects these exact endpoints:

| Method & Path | Purpose | Request Format | Response Format |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Health check | None | `{ status: 'ok', service: 'rythuvaani' }` |
| `POST /api/voice-turn` | Full voice loop (Sarvam STT → PII Guard → Gemini → Sarvam TTS) | `multipart/form-data` (`audio` Blob + `history` JSON string) | `BackendTurnResponse` JSON (transcripts, Telugu/Tenglish/English replies, `audioBase64`, `farmerProfile`, `blockers`, `visitStops`, `matchedSchemes`) |
| `POST /api/chat` | Text backup loop (PII Guard → Gemini → Sarvam TTS) | `application/json` (`{ message, language, history, currentProfile }`) | Same `BackendTurnResponse` JSON shape |

---

## 8. Required Dependencies

Most dependencies are already installed in `package.json`. You will only need:
- **`multer`** + **`@types/multer`** — To parse `multipart/form-data` audio file uploads in `POST /api/voice-turn`.
- *(Optional)* Standard `fetch` (built into Node 18+/22) can call Sarvam AI's REST APIs directly without extra SDKs.
- *(Optional)* `firebase-admin` — **Only** if you later decide to store non-PII scheme rules or anonymized pass logs in Firestore.

---

## 9. Recommended Backend Architecture

Because you want to deploy on **Vercel** (`vercel.json` is already in your project):

- **Shared Backend Logic (`server/` or `lib/`)**:
  - Keep reusable helpers in clean server-side modules (e.g., PII redaction, Sarvam STT/TTS client, Gemini client with grounded `SCHEME_RULES` + `RESPONSE_SCHEMA`).
- **Dual Compatibility (Local Dev + Vercel Serverless)**:
  - **Local Development**: `server.ts` continues to run Express + Vite on `http://localhost:3000`.
  - **Vercel Production**: Create Vercel Serverless Function entry points inside an `api/` folder (`api/health.ts`, `api/chat.ts`, `api/voice-turn.ts`) that call those shared server modules—or export the Express app as a Vercel serverless handler.

---

## 10. Potential Deployment Issues (Vercel)

1. **Missing `api/` Folder for Vercel**:
   - Right now, `vercel.json` routes `/api/(.*)` to `/api/$1`, **but there is no `api/` folder yet**. `server.ts` uses `app.listen()`, which works locally on your computer but **does not run** as a persistent server on Vercel. We will need to expose the `/api/*` routes as Vercel Serverless Functions when we build the backend.
2. **Serverless Timeout Limits**:
   - Vercel's free (Hobby) plan has a **10-second** execution limit per API call. Since `/api/voice-turn` chains 3 AI calls (Sarvam STT → Gemini → Sarvam TTS), we should keep audio clips short, use a fast Gemini model, and set `maxDuration` if needed.
3. **Request Size Limit**:
   - Vercel Serverless Functions have a **4.5 MB** payload limit. Short voice turns (5–20 seconds of `webm`/`mp4`) are usually 50 KB–300 KB, which is well within the limit, but very long recordings could fail if not capped.
4. **Gemini Model Name**:
   - `server.ts` currently specifies `model: 'gemini-helium'`. When deploying to Vercel with a standard Google AI Studio `GEMINI_API_KEY`, we should verify/use a standard public Gemini model ID (such as `gemini-2.5-flash`) so it doesn't fail with a model-not-found error.
5. **Environment Variables**:
   - `SARVAM_API_KEY` and `GEMINI_API_KEY` must be added in Vercel's **Project Settings → Environment Variables** and must **never** start with `VITE_` (anything starting with `VITE_` gets exposed to the browser).
6. **Microphone HTTPS Requirement**:
   - Browsers only allow microphone access on `localhost` or `https://` websites. Vercel automatically provides `https://`, so mic recording will work in production.

---

## Next Step
Please review this analysis. Once you give your **approval**, I can proceed to wire up the secure backend (`POST /api/voice-turn` with Sarvam STT + Google Gemini + Sarvam TTS, update `POST /api/chat`, and make it Vercel-ready) without changing your existing frontend design.
