import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BackendTurnResponse,
  ConversationTurn,
  FarmerProfile,
  LanguageMode,
  VoiceState,
} from '../types';
import { applyTranscriptEntities } from '../utils/entityExtractor';
import { redactPII } from '../utils/piiGuard';
import { cancelSpeech, speakText } from '../utils/speech';

export type VoiceSource = 'demo' | 'live';

// Default to MOCK_MODE = true so the app runs cleanly out of the box without a live backend.
export const MOCK_MODE = true;

interface UseVoiceAgentOptions {
  profile: FarmerProfile;
  language: LanguageMode;
  onUpdateProfile: (updater: (prev: FarmerProfile) => FarmerProfile) => void;
  onRedaction?: (count: number, types: string[]) => void;
  onError?: (message: string | null) => void;
  onCustomProfileLoaded?: () => void;
}

function mapMicErrorToBilingual(err: unknown): string {
  const errObj = err as { name?: string; message?: string };
  const name = errObj?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి బ్రౌజర్ సెట్టింగ్స్‌లో మైక్ ఆన్ చేయండి. • Microphone access denied — please allow mic permission or switch to Demo (Mock).';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'మైక్రోఫోన్ కనుగొనబడలేదు. దయచేసి మైక్ కనెక్ట్ చేసి మళ్లీ ప్రయత్నించండి. • No microphone found — please connect a mic or type below.';
  }
  return errObj?.message
    ? `వాయిస్ బ్యాకెండ్ లోపం. • ${errObj.message}`
    : 'బ్యాకెండ్ వాయిస్ సర్వర్‌ను సంప్రదించలేకపోయాము. • Unable to reach /api/voice-turn. Switch to Demo (Mock) in Agent Trace.';
}

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

function base64ToBlobUrl(audioBase64: string, audioMimeType = 'audio/wav'): string {
  const cleaned = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
  const binary = window.atob(cleaned.trim());
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: audioMimeType });
  return URL.createObjectURL(blob);
}

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext || win.webkitAudioContext || null;
}

export function useVoiceAgent({
  profile,
  language,
  onUpdateProfile,
  onRedaction,
  onError,
  onCustomProfileLoaded,
}: UseVoiceAgentOptions) {
  const [voiceSource, setVoiceSourceState] = useState<VoiceSource>(
    MOCK_MODE ? 'demo' : 'live'
  );
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const profileRef = useRef<FarmerProfile>(profile);
  const languageRef = useRef<LanguageMode>(language);
  const isMutedRef = useRef<boolean>(isMuted);
  const historyRef = useRef<ConversationTurn[]>([]);

  // Demo timers / browser speech synthesis handle
  const speechHandleRef = useRef<{ stop: () => void } | null>(null);
  const demoLevelTimerRef = useRef<number | null>(null);
  const demoReplyTimerRef = useRef<number | null>(null);

  // Live MediaRecorder + Web Audio analyser refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recorderMimeRef = useRef<string>('audio/webm');

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRafRef = useRef<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioObjectUrlRef = useRef<string | null>(null);
  const lastAudioRef = useRef<{ base64: string; mimeType: string } | null>(null);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    isMutedRef.current = isMuted;
    if (audioElRef.current) {
      audioElRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const stopAnalyser = useCallback(() => {
    if (analyserRafRef.current !== null) {
      window.cancelAnimationFrame(analyserRafRef.current);
      analyserRafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    if (speechHandleRef.current) {
      speechHandleRef.current.stop();
      speechHandleRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current = null;
    }
    if (audioObjectUrlRef.current) {
      URL.revokeObjectURL(audioObjectUrlRef.current);
      audioObjectUrlRef.current = null;
    }
    cancelSpeech();
  }, []);

  const stopMicStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (demoReplyTimerRef.current) {
      window.clearTimeout(demoReplyTimerRef.current);
      demoReplyTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.ondataavailable = null;
      mediaRecorderRef.current.onstop = null;
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors on already-closed recorders
      }
    }
    mediaRecorderRef.current = null;
    recordedChunksRef.current = [];
    stopMicStream();
    stopPlayback();
    stopAnalyser();
    setAudioLevel(0);
  }, [stopAnalyser, stopMicStream, stopPlayback]);

  // Animated RMS curve for Demo mode (Live mode uses real Web Audio AnalyserNode levels!)
  useEffect(() => {
    if (demoLevelTimerRef.current) {
      window.clearInterval(demoLevelTimerRef.current);
      demoLevelTimerRef.current = null;
    }

    if (voiceSource === 'live' && (voiceState === 'listening' || voiceState === 'speaking')) {
      return;
    }

    if (voiceState === 'idle') {
      setAudioLevel(0);
      return;
    }

    if (voiceState === 'thinking') {
      setAudioLevel(0.28);
      return;
    }

    let tick = 0;
    demoLevelTimerRef.current = window.setInterval(() => {
      tick += 0.35;
      const base = voiceState === 'speaking' ? 0.62 : 0.42;
      const amp = voiceState === 'speaking' ? 0.34 : 0.25;
      const next = Math.max(
        0.12,
        Math.min(1, base + Math.sin(tick) * amp * 0.65 + Math.cos(tick * 1.9) * amp * 0.35)
      );
      setAudioLevel(Number(next.toFixed(2)));
    }, 110);

    return () => {
      if (demoLevelTimerRef.current) {
        window.clearInterval(demoLevelTimerRef.current);
        demoLevelTimerRef.current = null;
      }
    };
  }, [voiceSource, voiceState]);

  useEffect(() => {
    return () => {
      stopAudio();
      if (demoLevelTimerRef.current) window.clearInterval(demoLevelTimerRef.current);
    };
  }, [stopAudio]);

  const startAnalyserLoop = useCallback((analyser: AnalyserNode) => {
    analyser.fftSize = 256;
    const data = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        sum += data[i];
      }
      const avg = data.length > 0 ? sum / data.length : 0;
      // Normalize gently to 0..1 for responsive orbital scaling & waveform shimmer
      const normalized = Math.max(0.06, Math.min(1, (avg / 140) * 1.25));
      setAudioLevel(Number(normalized.toFixed(2)));
      analyserRafRef.current = window.requestAnimationFrame(tick);
    };

    analyserRafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const playBase64Audio = useCallback(
    async (audioBase64: string, audioMimeType = 'audio/wav', fallbackText?: string) => {
      stopPlayback();
      stopAnalyser();
      setVoiceState('speaking');

      try {
        const url = base64ToBlobUrl(audioBase64, audioMimeType);
        audioObjectUrlRef.current = url;

        const audio = new Audio(url);
        audio.muted = isMutedRef.current;
        audioElRef.current = audio;

        const AudioCtx = getAudioContextCtor();
        if (AudioCtx) {
          const ctx = new AudioCtx();
          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => {});
          }
          const source = ctx.createMediaElementSource(audio);
          const analyser = ctx.createAnalyser();
          source.connect(analyser);
          analyser.connect(ctx.destination);
          audioCtxRef.current = ctx;
          startAnalyserLoop(analyser);
        }

        const finish = () => {
          stopAnalyser();
          if (audioObjectUrlRef.current) {
            URL.revokeObjectURL(audioObjectUrlRef.current);
            audioObjectUrlRef.current = null;
          }
          audioElRef.current = null;
          setAudioLevel(0);
          setVoiceState('idle');
        };

        audio.onended = finish;
        audio.onerror = () => {
          finish();
        };

        await audio.play();
      } catch {
        stopAnalyser();
        if (fallbackText) {
          speechHandleRef.current = speakText(fallbackText, languageRef.current === 'en' ? 'en' : 'te', () => {
            speechHandleRef.current = null;
            setVoiceState('idle');
          });
        } else {
          setVoiceState('idle');
        }
      }
    },
    [startAnalyserLoop, stopAnalyser, stopPlayback]
  );

  const speakCurrentGuidance = useCallback(
    (targetProfile: FarmerProfile, lang: LanguageMode, forceSpeak = false) => {
      if (isMutedRef.current && !forceSpeak) {
        setVoiceState('speaking');
        demoReplyTimerRef.current = window.setTimeout(() => {
          setVoiceState('idle');
        }, 4200);
        return;
      }

      stopPlayback();
      setVoiceState('speaking');
      const spokenText = lang === 'en' ? targetProfile.aiResponse.en : targetProfile.aiResponse.te;
      speechHandleRef.current = speakText(spokenText, lang === 'en' ? 'en' : 'te', () => {
        speechHandleRef.current = null;
        setVoiceState('idle');
      });
    },
    [stopPlayback]
  );

  const applyBackendResponse = useCallback(
    (payload: BackendTurnResponse, fallbackUserText?: string) => {
      const userTeRaw = payload.userTranscript || fallbackUserText || '';
      const userEnRaw = payload.userTranscriptEnglish || fallbackUserText || userTeRaw;
      const replyTeRaw = payload.replyTelugu || '';
      const replyEnRaw = payload.replyEnglish || replyTeRaw;

      const userTeSafe = redactPII(userTeRaw);
      const userEnSafe = redactPII(userEnRaw);
      const replyTeSafe = redactPII(replyTeRaw);
      const replyEnSafe = redactPII(replyEnRaw);

      const totalRedacted =
        userTeSafe.redactedCount +
        userEnSafe.redactedCount +
        replyTeSafe.redactedCount +
        replyEnSafe.redactedCount;
      if (totalRedacted > 0) {
        const types = Array.from(
          new Set([
            ...userTeSafe.redactedTypes,
            ...userEnSafe.redactedTypes,
            ...replyTeSafe.redactedTypes,
            ...replyEnSafe.redactedTypes,
          ])
        );
        onRedaction?.(totalRedacted, types);
      }

      if (userTeSafe.sanitized || replyTeSafe.sanitized) {
        historyRef.current = [
          ...historyRef.current.slice(-10),
          {
            role: 'user' as const,
            textTe: userTeSafe.sanitized,
            textEn: userEnSafe.sanitized,
          },
          {
            role: 'assistant' as const,
            textTe: replyTeSafe.sanitized,
            textEn: replyEnSafe.sanitized,
          },
        ];
      }

      const current = profileRef.current;
      const incomingProfile = payload.farmerProfile || {};
      const nextVillage = incomingProfile.village || current.village;
      const nextLandLabel = incomingProfile.landLabel || current.landLabel;
      const nextLandTypeKey = incomingProfile.landTypeKey || current.landTypeKey;
      const nextCrop = incomingProfile.crop || current.crop;
      const nextSnapshot =
        Array.isArray(incomingProfile.snapshot) && incomingProfile.snapshot.length > 0
          ? incomingProfile.snapshot
          : current.snapshot;
      const nextDocuments =
        Array.isArray(incomingProfile.documents) && incomingProfile.documents.length > 0
          ? incomingProfile.documents
          : current.documents;
      const nextVisitStops =
        Array.isArray(payload.visitStops) && payload.visitStops.length > 0
          ? payload.visitStops
          : current.visitSteps;
      const nextSchemes =
        Array.isArray(payload.matchedSchemes) && payload.matchedSchemes.length > 0
          ? payload.matchedSchemes
          : current.matchedSchemes;

      const blockerArray = Array.isArray(payload.blockers)
        ? payload.blockers.filter(Boolean)
        : typeof payload.blockers === 'string' && payload.blockers.trim()
          ? [payload.blockers.trim()]
          : [];

      let nextProfile: FarmerProfile = {
        ...current,
        name: incomingProfile.name || current.name,
        village: nextVillage,
        landTypeKey: nextLandTypeKey,
        landLabel: nextLandLabel,
        crop: nextCrop,
        cropKey: nextCrop.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || current.cropKey,
        passCode: incomingProfile.passCode || current.passCode,
        portal: incomingProfile.portal || current.portal,
        helpline: incomingProfile.helpline || current.helpline,
        summaryLine: `${nextVillage} • ${incomingProfile.name || current.name} (${nextLandLabel}) • ${nextCrop}`,
        userUtterance: {
          te: userTeSafe.sanitized || current.userUtterance.te,
          tenglish: userTeSafe.sanitized || current.userUtterance.tenglish,
          en: userEnSafe.sanitized || current.userUtterance.en,
        },
        aiResponse: {
          te: replyTeSafe.sanitized || current.aiResponse.te,
          tenglish: replyTeSafe.sanitized || current.aiResponse.tenglish,
          en: replyEnSafe.sanitized || current.aiResponse.en,
        },
        snapshot: nextSnapshot,
        documents: nextDocuments,
        visitSteps: nextVisitStops,
        matchedSchemes: nextSchemes,
        riskFlags: blockerArray.length > 0 ? blockerArray : current.riskFlags,
        blockersSummary: blockerArray.length > 0 ? blockerArray.join(' • ') : current.blockersSummary,
        actionsNeededCount: nextSnapshot.filter((item) => item.status === 'action').length,
      };

      // If backend omitted structured snapshot fields, apply lightweight keyword sync automatically
      if (!incomingProfile.snapshot || incomingProfile.snapshot.length === 0) {
        nextProfile = applyTranscriptEntities(nextProfile, `${userTeSafe.sanitized} ${userEnSafe.sanitized}`, 'user').profile;
      }

      onCustomProfileLoaded?.();
      onUpdateProfile(() => nextProfile);

      if (payload.audioBase64 && payload.audioBase64.trim()) {
        const mimeType = payload.audioMimeType || 'audio/wav';
        lastAudioRef.current = { base64: payload.audioBase64, mimeType };
        void playBase64Audio(
          payload.audioBase64,
          mimeType,
          languageRef.current === 'en' ? nextProfile.aiResponse.en : nextProfile.aiResponse.te
        );
      } else {
        lastAudioRef.current = null;
        speakCurrentGuidance(nextProfile, languageRef.current);
      }
    },
    [onCustomProfileLoaded, onRedaction, onUpdateProfile, playBase64Audio, speakCurrentGuidance]
  );

  const uploadVoiceTurn = useCallback(
    async (audioBlob: Blob) => {
      setVoiceState('thinking');
      setAudioLevel(0.28);

      const extension = audioBlob.type.includes('ogg')
        ? 'ogg'
        : audioBlob.type.includes('mp4')
          ? 'mp4'
          : 'webm';

      const formData = new FormData();
      formData.append('audio', audioBlob, `farmer-turn.${extension}`);
      formData.append('history', JSON.stringify(historyRef.current));

      try {
        const res = await fetch('/api/voice-turn', {
          method: 'POST',
          body: formData,
        });
        const payload = (await res.json().catch(() => ({}))) as BackendTurnResponse & {
          error?: string;
        };
        if (!res.ok) {
          throw new Error(payload.error || `Voice backend returned HTTP ${res.status}.`);
        }
        applyBackendResponse(payload);
      } catch (err) {
        setVoiceState('idle');
        setAudioLevel(0);
        onError?.(mapMicErrorToBilingual(err));
      }
    },
    [applyBackendResponse, onError]
  );

  const startLiveRecording = useCallback(async () => {
    stopAudio();

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onError?.(
        'ఈ బ్రౌజర్‌లో మైక్రోఫోన్ రికార్డింగ్ అందుబాటులో లేదు. • Microphone recording is not supported in this browser. Please type below or switch to Demo (Mock).'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      // Connect Web Audio AnalyserNode so the golden orb pulses with live mic input
      const AudioCtx = getAudioContextCtor();
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        source.connect(analyser);
        audioCtxRef.current = ctx;
        startAnalyserLoop(analyser);
      }

      const preferredMime = pickSupportedAudioMime();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      recorderMimeRef.current = recorder.mimeType || preferredMime || 'audio/webm';
      recordedChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const chunks = recordedChunksRef.current;
        recordedChunksRef.current = [];
        mediaRecorderRef.current = null;
        stopMicStream();
        stopAnalyser();

        if (chunks.length === 0) {
          setVoiceState('idle');
          setAudioLevel(0);
          return;
        }
        const audioBlob = new Blob(chunks, { type: recorderMimeRef.current });
        void uploadVoiceTurn(audioBlob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setVoiceState('listening');
    } catch (err) {
      stopAudio();
      setVoiceState('idle');
      onError?.(mapMicErrorToBilingual(err));
    }
  }, [onError, startAnalyserLoop, stopAnalyser, stopAudio, stopMicStream, uploadVoiceTurn]);

  const stopLiveRecordingAndSend = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      stopMicStream();
      stopAnalyser();
      setVoiceState('idle');
    }
  }, [stopAnalyser, stopMicStream]);

  const setVoiceSource = useCallback(
    (nextSource: VoiceSource) => {
      stopAudio();
      onError?.(null);
      setVoiceState('idle');
      setVoiceSourceState(nextSource);
    },
    [onError, stopAudio]
  );

  // Tap 1: Start recording ('listening') | Tap 2: Stop recording & POST /api/voice-turn ('thinking' -> 'speaking' -> 'idle')
  const toggleVoice = useCallback(() => {
    onError?.(null);

    if (voiceSource === 'live') {
      if (voiceState === 'listening') {
        stopLiveRecordingAndSend();
        return;
      }
      if (voiceState === 'speaking') {
        stopPlayback();
        stopAnalyser();
        setAudioLevel(0);
        setVoiceState('idle');
        return;
      }
      if (voiceState === 'idle') {
        void startLiveRecording();
      }
      return;
    }

    // Demo (Mock) mode toggle
    if (voiceState === 'idle') {
      stopAudio();
      setVoiceState('listening');
      return;
    }
    if (voiceState === 'listening') {
      speakCurrentGuidance(profileRef.current, languageRef.current, !isMutedRef.current);
      return;
    }
    if (voiceState === 'speaking') {
      stopAudio();
      setVoiceState('listening');
    }
  }, [
    onError,
    speakCurrentGuidance,
    startLiveRecording,
    stopAnalyser,
    stopAudio,
    stopLiveRecordingAndSend,
    stopPlayback,
    voiceSource,
    voiceState,
  ]);

  const setManualVoiceState = useCallback(
    (next: VoiceState) => {
      stopAudio();
      onError?.(null);
      setVoiceState(next);
    },
    [onError, stopAudio]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioElRef.current) {
        audioElRef.current.muted = next;
      }
      if (next && speechHandleRef.current) {
        cancelSpeech();
      }
      return next;
    });
  }, []);

  const replayResponse = useCallback(() => {
    if (lastAudioRef.current) {
      void playBase64Audio(
        lastAudioRef.current.base64,
        lastAudioRef.current.mimeType,
        languageRef.current === 'en' ? profileRef.current.aiResponse.en : profileRef.current.aiResponse.te
      );
      return;
    }
    speakCurrentGuidance(profileRef.current, languageRef.current, true);
  }, [playBase64Audio, speakCurrentGuidance]);

  const sendTextMessage = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed) return;

      onError?.(null);
      stopAudio();

      // Always mask PII client-side BEFORE displaying or sending
      const { sanitized, redactedCount, redactedTypes } = redactPII(trimmed);
      if (redactedCount > 0) {
        onRedaction?.(redactedCount, redactedTypes);
      }

      onUpdateProfile((prev) => {
        const base: FarmerProfile = {
          ...prev,
          userUtterance: {
            te: sanitized,
            tenglish: sanitized,
            en: sanitized,
          },
        };
        return applyTranscriptEntities(base, sanitized, 'user').profile;
      });

      setVoiceState('thinking');

      if (voiceSource === 'demo') {
        const lower = sanitized.toLowerCase();
        const mentionsPii = redactedCount > 0;
        const mentionsCccr =
          lower.includes('ccrc') || lower.includes('lease') || lower.includes('koulu') || lower.includes('కౌలు');
        const mentionsLoan = lower.includes('loan') || lower.includes('vaddi') || lower.includes('రుణ');
        const mentionsDrip =
          lower.includes('drip') || lower.includes('apmip') || lower.includes('sprinkler') || lower.includes('డ్రిప్');

        let replyTe =
          'మీ సమాచారం నమోదు చేశాను. మీ గ్రామ సచివాలయం మరియు RSK కౌంటర్ పాస్ జాబితా సిద్ధంగా ఉంది — ముందుగా NPCI బ్యాంక్ సీడింగ్ మరియు e-KYC పూర్తి చేయండి.';
        let replyTenglish =
          'Mee samacharam namodhu chesanu. Mee Grama Sachivalayam mariyu RSK Counter Pass jabhitha siddhanga undhi — munduga NPCI bank seeding mariyu e-KYC poorthi cheyandi.';
        let replyEn =
          'I have noted your question. Your Village Secretariat and RSK Counter Pass checklist is ready — prioritize NPCI bank seeding and biometric e-KYC first.';

        if (mentionsPii) {
          replyTe =
            'భద్రత కోసం మీ వ్యక్తిగత నంబర్‌ను (Aadhaar/Account/OTP) దాచివేసాను. దయచేసి ఎప్పుడూ వ్యక్తిగత నంబర్లు చెప్పకండి. మీ RSK పాస్ సిద్ధంగా ఉంది — బ్యాంకులో NPCI లింక్ మరియు RSK లో e-KYC చేసుకోండి.';
          replyTenglish =
            'Bhadratha kosam mee vyakthigatha number-nu (Aadhaar/Account/OTP) daachivesanu. Dayachesi eppudu personal numbers cheppakandi. Mee RSK pass siddhanga undhi — banklo NPCI link mariyu RSK lo e-KYC chesukondi.';
          replyEn =
            'For your safety, sensitive ID/account digits were automatically masked. Never share Aadhaar, bank account, or OTP details. Your RSK Counter Pass checklist is ready below.';
        } else if (mentionsCccr) {
          replyTe =
            'కౌలు రైతులకు CCRC కార్డు తప్పనిసరి. భూ యజమానితో కలిసి గ్రామ సచివాలయంలో CCRC కార్డు తీసుకుని, బ్యాంకు ఖాతాకు NPCI/DBT సీడింగ్ చేయించుకోండి.';
          replyTenglish =
            'Koulu raithulaku CCRC card thappanisari. Bhoo yajamanitho kalisi Grama Sachivalayamlo CCRC card teesukoni, bank khathaku NPCI/DBT seeding cheyinchukondi.';
          replyEn =
            'A CCRC card is mandatory for tenant farmers. Visit the Village Secretariat with the landowner to get the CCRC card, and verify NPCI/DBT seeding at your bank branch.';
        } else if (mentionsLoan) {
          replyTe =
            'వడ్డీ లేని రుణాలు (Vaddi Leni Runalu) పొందాలంటే గడువు లోపు పంట రుణం చెల్లించిన రసీదును బ్యాంకు నుండి తీసుకుని RSK లో ధృవీకరించుకోండి.';
          replyTenglish =
            'Vaddi Leni Runalu pondhalante gaduvu lopu panta runam chellinchina raseedunu bank nundi teesukoni RSK lo dhruveekarinchukondi.';
          replyEn =
            'To qualify for Vaddi Leni Runalu, collect your timely crop loan repayment receipt from the bank branch and verify it with your RSK counter.';
        } else if (mentionsDrip) {
          replyTe =
            'APMIP డ్రిప్ లేదా స్ప్రింక్లర్ సబ్సిడీ కోసం ముందుగా RSK లో e-Crop నమోదు పూర్తి చేసి, నీటి వనరు వివరాలతో మండల ఉద్యానవన అధికారిని కలవండి.';
          replyTenglish =
            'APMIP drip ledha sprinkler subsidy kosam munduga RSK lo e-Crop namodhu poorthi chesi, neeti vanaru vivaralatho mandal udyanavana adhikarini kalavandi.';
          replyEn =
            'For APMIP drip or sprinkler subsidy, confirm your e-Crop entry at the RSK first, then submit your water-source note at the Mandal Horticulture Desk.';
        }

        demoReplyTimerRef.current = window.setTimeout(() => {
          lastAudioRef.current = null;
          const current = profileRef.current;
          const withUser = applyTranscriptEntities(
            {
              ...current,
              userUtterance: { te: sanitized, tenglish: sanitized, en: sanitized },
            },
            sanitized,
            'user'
          ).profile;

          const nextProfile: FarmerProfile = applyTranscriptEntities(
            {
              ...withUser,
              aiResponse: { te: replyTe, tenglish: replyTenglish, en: replyEn },
            },
            replyEn,
            'bot'
          ).profile;

          historyRef.current = [
            ...historyRef.current.slice(-10),
            { role: 'user', textTe: sanitized, textEn: sanitized },
            { role: 'assistant', textTe: replyTe, textEn: replyEn },
          ];

          onCustomProfileLoaded?.();
          onUpdateProfile(() => nextProfile);
          speakCurrentGuidance(nextProfile, languageRef.current);
        }, 700);
        return;
      }

      // Live mode backup text box -> POST /api/chat expecting the exact same BackendTurnResponse shape
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: sanitized,
            language: languageRef.current,
            history: historyRef.current,
            currentProfile: profileRef.current,
          }),
        });
        const payload = (await res.json().catch(() => ({}))) as BackendTurnResponse & {
          error?: string;
        };
        if (!res.ok) {
          throw new Error(payload.error || 'Could not reach RythuVaani backend.');
        }
        applyBackendResponse(payload, sanitized);
      } catch (err) {
        setVoiceState('idle');
        setAudioLevel(0);
        onError?.(mapMicErrorToBilingual(err));
      }
    },
    [applyBackendResponse, onCustomProfileLoaded, onError, onRedaction, onUpdateProfile, speakCurrentGuidance, stopAudio, voiceSource]
  );

  return {
    voiceSource,
    setVoiceSource,
    voiceState,
    audioLevel,
    isMuted,
    toggleVoice,
    setManualVoiceState,
    toggleMute,
    replayResponse,
    sendTextMessage,
    stopAudio,
  };
}
