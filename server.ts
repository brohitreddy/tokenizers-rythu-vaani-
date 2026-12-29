import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function redactServerPII(input: string): { sanitized: string; redactedCount: number } {
  let sanitized = input;
  let redactedCount = 0;

  sanitized = sanitized.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, () => {
    redactedCount += 1;
    return '[REDACTED_ID]';
  });
  sanitized = sanitized.replace(/(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, () => {
    redactedCount += 1;
    return '[REDACTED_PHONE]';
  });
  sanitized = sanitized.replace(/\b\d{9,18}\b/g, () => {
    redactedCount += 1;
    return '[REDACTED_ACCOUNT]';
  });
  sanitized = sanitized.replace(/\b(otp|code|pin)\s*[:=-]?\s*\d{4,6}\b/gi, (_, label: string) => {
    redactedCount += 1;
    return `${label}: [REDACTED_OTP]`;
  });

  return { sanitized, redactedCount };
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as Error & { status?: number }).status = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const SYSTEM_INSTRUCTION = `You are RythuVaani (రైతువాణి), a warm, empathetic, Zero-PII Telugu voice preparation assistant for Andhra Pradesh farmers.
Your job is to help farmers understand Andhra Pradesh agriculture schemes (Annadata Sukhibhava, Vaddi Leni Runalu, Seed Subsidy, APMIP) and prepare an ordered RSK (Rythu Seva Kendra) Counter Pass checklist.

CRITICAL RULES:
1. NEVER ask for, repeat, or store Aadhaar numbers, Bank Account numbers, phone numbers, or OTPs. If the user provides sensitive numbers, gently remind them in Telugu and English never to share personal IDs/OTPs.
2. Keep replies natural, concise (2-3 spoken sentences), warm, and actionable—written for rural farmers listening by voice.
3. Always provide the response in ALL THREE scripts:
   - "te": Natural spoken Telugu script
   - "tenglish": Easy-to-read Telugu in Roman script
   - "en": Clear, polite English translation
4. Based on what the farmer says, update the farmer's RSK Counter Pass fields (village, landLabel, landTypeKey, crop, actionsNeededCount, snapshot, visitSteps, documents, matchedSchemes, riskFlags, blockersSummary). Keep existing details from currentProfile if the user did not change them.
5. For "landTypeKey", use only one of: "tenant_koulu", "owner_pattadar", "owner_large".
6. For "snapshot" items, always include exactly 6 concise items covering Village, Land, Crop, Land Proof, Bank Link, and e-KYC/e-Crop. Use status "ok", "action", or "pending".
7. For "visitSteps", always return exactly 3 ordered steps ("01", "02", "03") in practical order (e.g., Bank Branch -> Village Secretariat -> RSK).
8. For "documents", return 4 practical items with both Telugu and English labels.
9. Official portal examples: annadathasukhibhava.ap.gov.in, apagri.ap.gov.in, apagrisnet.gov.in, apmip.ap.gov.in. Helpline is 155251.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    userUtterance: {
      type: 'object',
      properties: {
        te: { type: 'string' },
        tenglish: { type: 'string' },
        en: { type: 'string' },
      },
      required: ['te', 'tenglish', 'en'],
    },
    aiResponse: {
      type: 'object',
      properties: {
        te: { type: 'string' },
        tenglish: { type: 'string' },
        en: { type: 'string' },
      },
      required: ['te', 'tenglish', 'en'],
    },
    village: { type: 'string' },
    landTypeKey: { type: 'string', enum: ['tenant_koulu', 'owner_pattadar', 'owner_large'] },
    landLabel: { type: 'string' },
    crop: { type: 'string' },
    actionsNeededCount: { type: 'integer' },
    snapshot: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          value: { type: 'string' },
          status: { type: 'string', enum: ['ok', 'action', 'pending'] },
        },
        required: ['label', 'value', 'status'],
      },
    },
    visitSteps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          step: { type: 'string' },
          title: { type: 'string' },
          titleTe: { type: 'string' },
          description: { type: 'string' },
          descriptionTe: { type: 'string' },
          status: { type: 'string', enum: ['action', 'ready'] },
        },
        required: ['step', 'title', 'titleTe', 'description', 'descriptionTe', 'status'],
      },
    },
    documents: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          labelTe: { type: 'string' },
          labelEn: { type: 'string' },
          status: { type: 'string', enum: ['ok', 'action'] },
        },
        required: ['labelTe', 'labelEn', 'status'],
      },
    },
    matchedSchemes: {
      type: 'array',
      items: { type: 'string' },
    },
    riskFlags: {
      type: 'array',
      items: { type: 'string' },
    },
    blockersSummary: { type: 'string' },
    portal: { type: 'string' },
    helpline: { type: 'string' },
  },
  required: [
    'userUtterance',
    'aiResponse',
    'village',
    'landTypeKey',
    'landLabel',
    'crop',
    'actionsNeededCount',
    'snapshot',
    'visitSteps',
    'documents',
    'matchedSchemes',
    'riskFlags',
    'blockersSummary',
    'portal',
    'helpline',
  ],
};

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'rythuvaani' });
});

/**
 * -----------------------------------------------------------------------------
 * BACKEND HANDOFF STUB: POST /api/voice-turn
 * -----------------------------------------------------------------------------
 * Expected Request: multipart/form-data
 *   - audio: Blob/File (audio/webm, audio/ogg, or audio/mp4 recorded via MediaRecorder)
 *   - history: JSON string of [{ role: 'user' | 'assistant', textTe, textEn }]
 *
 * Plug in your pipeline here (recommended order):
 *   1. Parse multipart upload (e.g., `multer` memoryStorage) to get req.file.buffer.
 *   2. Sarvam STT (process.env.SARVAM_API_KEY):
 *        Send audio buffer to Sarvam Speech-to-Text (`te-IN`) -> get userTranscript.
 *   3. Zero-PII Guard:
 *        Run `redactServerPII(userTranscript)` before calling any LLM.
 *   4. Gemini LLM (process.env.GEMINI_API_KEY):
 *        Call `ai.interactions.create({ model: 'gemini-helium', ... })` with sanitized
 *        transcript + history to produce Telugu reply, English translation, updated
 *        farmerProfile, blockers, visitStops, and matchedSchemes.
 *   5. Sarvam TTS (process.env.SARVAM_API_KEY):
 *        Synthesize `replyTelugu` to audio -> return base64 in `audioBase64` + `audioMimeType`.
 *
 * Expected JSON Response Shape (shared with POST /api/chat):
 *   {
 *     userTranscript: string,         // Telugu / spoken transcript
 *     userTranscriptEnglish: string,  // English translation of user turn
 *     replyTelugu: string,            // Telugu AI reply
 *     replyEnglish: string,           // English translation of AI reply
 *     audioBase64: string,            // Raw base64 audio bytes (no data: prefix required)
 *     audioMimeType: string,          // e.g. "audio/wav" or "audio/mpeg"
 *     farmerProfile: {
 *       name?: string,
 *       village?: string,
 *       landTypeKey?: "tenant_koulu" | "owner_pattadar" | "owner_large",
 *       landLabel?: string,
 *       crop?: string,
 *       passCode?: string,
 *       portal?: string,
 *       helpline?: string,
 *       snapshot?: [{ label, value, status: "ok" | "action" | "pending" }],
 *       documents?: [{ labelTe, labelEn, status: "ok" | "action" }]
 *     },
 *     blockers: string[],             // Detected risk flags / blocker descriptions
 *     visitStops: [{ step, title, titleTe, description, descriptionTe, status: "action" | "ready" }],
 *     matchedSchemes: string[]
 *   }
 * -----------------------------------------------------------------------------
 */
app.post('/api/voice-turn', (_req: Request, res: Response) => {
  res.status(501).json({
    error:
      'POST /api/voice-turn is ready for backend wiring (Sarvam STT + Gemini LLM + Sarvam TTS). Switch to Demo (Mock) in Agent Trace to preview.',
    expectedRequest: {
      contentType: 'multipart/form-data',
      fields: {
        audio: 'Blob (audio/webm | audio/ogg | audio/mp4)',
        history: 'JSON array of { role, textTe, textEn }',
      },
    },
    expectedResponse: {
      userTranscript: '',
      userTranscriptEnglish: '',
      replyTelugu: '',
      replyEnglish: '',
      audioBase64: '',
      audioMimeType: 'audio/wav',
      farmerProfile: {
        village: '',
        landTypeKey: 'tenant_koulu',
        landLabel: '',
        crop: '',
        snapshot: [],
        documents: [],
      },
      blockers: [],
      visitStops: [],
      matchedSchemes: [],
    },
  });
});

/**
 * Backup text turn endpoint: POST /api/chat
 * Accepts JSON: { message, language, history, currentProfile }
 * Returns the exact same JSON response shape as POST /api/voice-turn.
 */
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const { message, language, history, currentProfile } = req.body ?? {};
    if (typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Please enter or speak a question first.' });
      return;
    }

    const { sanitized, redactedCount } = redactServerPII(message.trim());
    const ai = getGeminiClient();

    const safeHistory = Array.isArray(history)
      ? history.slice(-8).map((turn: { role?: string; textTe?: string; textEn?: string }) => ({
          role: turn?.role === 'assistant' ? 'assistant' : 'user',
          textTe: typeof turn?.textTe === 'string' ? redactServerPII(turn.textTe).sanitized : '',
          textEn: typeof turn?.textEn === 'string' ? redactServerPII(turn.textEn).sanitized : '',
        }))
      : [];

    const promptContext = JSON.stringify({
      activeLanguageMode: language || 'te',
      redactedPiiCount: redactedCount,
      history: safeHistory,
      currentProfile: {
        name: currentProfile?.name || 'Farmer',
        village: currentProfile?.village || 'Sabbavaram',
        landTypeKey: currentProfile?.landTypeKey || 'tenant_koulu',
        landLabel: currentProfile?.landLabel || 'Tenant / Koulu',
        crop: currentProfile?.crop || '2 Ac Paddy',
        snapshot: currentProfile?.snapshot || [],
        matchedSchemes: currentProfile?.matchedSchemes || [],
        riskFlags: currentProfile?.riskFlags || [],
      },
      farmerMessage: sanitized,
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: SYSTEM_INSTRUCTION,
      input: `Respond to the farmer's message and update their RSK Counter Pass preparation JSON.\nContext:\n${promptContext}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RESPONSE_SCHEMA,
      },
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'The voice assistant returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawText);

    // Optional: Plug in Sarvam TTS here to populate audioBase64 + audioMimeType for text turns.
    res.json({
      userTranscript: parsed.userUtterance?.te || sanitized,
      userTranscriptEnglish: parsed.userUtterance?.en || sanitized,
      replyTelugu: parsed.aiResponse?.te || '',
      replyEnglish: parsed.aiResponse?.en || '',
      audioBase64: '',
      audioMimeType: 'audio/wav',
      farmerProfile: {
        name: currentProfile?.name || 'Farmer',
        village: parsed.village,
        landTypeKey: parsed.landTypeKey,
        landLabel: parsed.landLabel,
        crop: parsed.crop,
        portal: parsed.portal,
        helpline: parsed.helpline,
        snapshot: parsed.snapshot,
        documents: parsed.documents,
      },
      blockers: parsed.blockersSummary ? [parsed.blockersSummary] : parsed.riskFlags || [],
      visitStops: parsed.visitSteps || [],
      matchedSchemes: parsed.matchedSchemes || [],
      redactedCount,
    });
  } catch (err: unknown) {
    const errorObj = err as { status?: number; message?: string };
    const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
    const message = errorObj?.message || 'Unable to reach RythuVaani AI right now.';
    if (status === 403 || status === 400) {
      res.status(status).json({
        error: message.includes('API_KEY')
          ? 'Please check your GEMINI_API_KEY configuration in Settings > Secrets.'
          : message,
      });
      return;
    }
    if (status === 429) {
      res.status(429).json({
        error: 'Rate limit reached. Please wait a moment and try again.',
      });
      return;
    }
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RythuVaani server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RythuVaani server:', err);
  process.exit(1);
});
