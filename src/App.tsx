import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AgentTraceDrawer, type DrawerTab } from './components/AgentTraceDrawer';
import { AmbientDust } from './components/AmbientDust';
import { SproutTopGlyph } from './components/BrandMark';
import { FullScreenPass } from './components/FullScreenPass';
import { IntroSplash } from './components/IntroSplash';
import { RskCounterPassSection } from './components/RskCounterPassSection';
import { VoiceOrb } from './components/VoiceOrb';
import { FARMER_PRESETS } from './data/presets';
import { useVoiceAgent } from './hooks/useVoiceAgent';
import type {
  AgentTraceState,
  FarmerProfile,
  LanguageMode,
  MobileTab,
} from './types';
import { copyPassSummary } from './utils/share';

export default function App() {
  const [enteredWorkspace, setEnteredWorkspace] = useState<boolean>(false);
  const [passOpen, setPassOpen] = useState<boolean>(false);
  const [activePresetId, setActivePresetId] = useState<string>(FARMER_PRESETS[0].id);
  const [profile, setProfile] = useState<FarmerProfile>(FARMER_PRESETS[0]);
  const [language, setLanguage] = useState<LanguageMode>('te');
  const [showSubtitles, setShowSubtitles] = useState<boolean>(false);
  const [traceOpen, setTraceOpen] = useState<boolean>(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('trace');
  const [mobileTab, setMobileTab] = useState<MobileTab>('voice');
  const [inputValue, setInputValue] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [redactedCount, setRedactedCount] = useState<number>(0);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 3200);
  }, []);

  const handleRedaction = useCallback(
    (count: number, types: string[]) => {
      setRedactedCount((prev) => prev + count);
      showToast(`Zero-PII guard masked ${types.join(', ')} before display.`);
    },
    [showToast]
  );

  const {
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
  } = useVoiceAgent({
    profile,
    language,
    onUpdateProfile: setProfile,
    onRedaction: handleRedaction,
    onError: setErrorMsg,
    onCustomProfileLoaded: () => setActivePresetId(''),
  });

  // Close overlays with Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (traceOpen) setTraceOpen(false);
        else if (passOpen) setPassOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [passOpen, traceOpen]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleSelectPreset = useCallback(
    (preset: FarmerProfile) => {
      setErrorMsg(null);
      setActivePresetId(preset.id);
      setProfile(preset);
      setManualVoiceState('idle');
      if (mobileTab === 'pass') {
        showToast(`Loaded ${preset.name}'s RSK Counter Pass`);
      }
    },
    [mobileTab, setManualVoiceState, showToast]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = inputValue;
    if (!text.trim()) return;
    setInputValue('');
    void sendTextMessage(text);
  };

  const handleShareWhatsApp = useCallback(async () => {
    const ok = await copyPassSummary(profile);
    showToast(ok ? 'Counter Pass copied for WhatsApp sharing.' : 'Opening WhatsApp share.');
  }, [profile, showToast]);

  const handlePrint = useCallback(() => {
    if (!passOpen) {
      setPassOpen(true);
      window.setTimeout(() => {
        if (typeof window.print === 'function') window.print();
      }, 150);
    } else if (typeof window.print === 'function') {
      window.print();
    }
  }, [passOpen]);

  const openDrawer = useCallback((tab: DrawerTab) => {
    setDrawerTab(tab);
    setTraceOpen(true);
  }, []);

  const traceState: AgentTraceState = {
    village: profile.village,
    landType: profile.landTypeKey,
    crop: profile.cropKey,
    riskFlags: profile.riskFlags,
    piiStored: false,
    redactedCount,
  };

  // Screen 1: Exact Intro Splash
  if (!enteredWorkspace) {
    return (
      <div className="screen-enter">
        <IntroSplash onEnter={() => setEnteredWorkspace(true)} />
      </div>
    );
  }

  const isSpeaking = voiceState === 'speaking';
  const isListening = voiceState === 'listening';
  const isThinking = voiceState === 'thinking';

  const topStageCopy = isSpeaking
    ? 'ACTIVE RESPONSE • TELUGU VOICE'
    : isListening
      ? 'LISTENING • SPEAK IN TELUGU OR ENGLISH'
      : isThinking
        ? 'CHECKING RULES • ZERO-PII GUARD'
        : 'TAP TO SPEAK • NATURAL TELUGU VOICE';

  const userDisplayText = profile.userUtterance[language];
  const aiDisplayText = profile.aiResponse[language];

  return (
    <div
      className={`${
        isSpeaking ? 'atmospheric-canvas-active' : 'atmospheric-canvas'
      } text-on-background font-body min-h-screen flex flex-col relative overflow-x-hidden transition-colors duration-300 screen-enter`}
    >
      <AmbientDust opacityClass={isSpeaking ? 'opacity-60' : 'opacity-55'} />

      {/* Hide main workspace during print when full-screen pass is active */}
      <div className={`relative z-10 min-h-screen flex flex-col ${passOpen ? 'no-print' : ''}`}>
        {/* RAZOR-THIN MINIMAL TOP BAR */}
        <header className="w-full border-b border-white/10 bg-transparent no-print">
          <div className="max-w-[1280px] mx-auto px-gutter-md sm:px-gutter-lg py-3 flex flex-wrap items-center justify-between gap-gutter-md">
            {/* Left: Sprout glyph + tracked-out uppercase RYTHUVAANI (returns to Screen 1) */}
            <button
              type="button"
              onClick={() => {
                stopAudio();
                setPassOpen(false);
                setTraceOpen(false);
                setEnteredWorkspace(false);
              }}
              className="flex items-center gap-2 sm:gap-gutter-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-sm whitespace-nowrap shrink-0"
            >
              <SproutTopGlyph size={20} />
              <span className="font-headline text-label-sm sm:text-label-lg text-on-surface tracking-widest uppercase">
                RYTHUVAANI
              </span>
            </button>

            {/* Center: Micro-nav links (Desktop >= 640px) */}
            <nav aria-label="Workspace sections" className="hidden md:flex items-center gap-gutter-lg">
              <button
                type="button"
                onClick={() => {
                  setPassOpen(false);
                  document.getElementById('voice-stage')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="font-label text-label-sm uppercase tracking-widest text-on-surface cursor-pointer whitespace-nowrap shrink-0"
              >
                VOICE
              </button>
              <button
                type="button"
                onClick={() => setPassOpen(true)}
                className="font-label text-label-sm uppercase tracking-widest text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                COUNTER PASS
              </button>
              <button
                type="button"
                onClick={() => openDrawer('schemes')}
                className="font-label text-label-sm uppercase tracking-widest text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                SCHEMES
              </button>
              <button
                type="button"
                onClick={() => openDrawer('trace')}
                className="font-label text-label-sm uppercase tracking-widest text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                TRACE
              </button>
            </nav>

            {/* Right: Mobile ZERO-PII compact (<640px) OR Desktop full right cluster */}
            <div className="flex items-center gap-2 sm:gap-gutter-md">
              <div
                role="group"
                aria-label="Language mode"
                className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white/[0.04] p-1"
              >
                <button
                  type="button"
                  onClick={() => setLanguage('te')}
                  className={`rounded-full px-2.5 py-1 font-telugu text-telugu-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    language === 'te' ? 'bg-white/10 text-on-surface' : 'text-on-surface-muted hover:text-on-surface'
                  }`}
                >
                  తెలుగు
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('tenglish')}
                  className={`rounded-full px-2.5 py-1 font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    language === 'tenglish'
                      ? 'bg-white/10 text-on-surface'
                      : 'text-on-surface-muted hover:text-on-surface'
                  }`}
                >
                  Tenglish
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`rounded-full px-2.5 py-1 font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    language === 'en' ? 'bg-white/10 text-on-surface' : 'text-on-surface-muted hover:text-on-surface'
                  }`}
                >
                  English
                </button>
              </div>

              <div className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-dot" aria-hidden="true" />
                <span className="font-label text-label-sm uppercase tracking-widest text-on-surface-subtle">
                  ZERO-PII
                </span>
              </div>

              <button
                id="agent-trace-toggle"
                type="button"
                onClick={() => openDrawer('trace')}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1.5 font-label text-label-sm uppercase tracking-widest text-primary hover:bg-primary/20 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />
                <span>AGENT TRACE</span>
              </button>
            </div>
          </div>
        </header>

        {/* MAIN WORKSPACE (Exact Box-Free Editorial Single-Column Flow) */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md sm:py-gutter-lg pb-24 sm:pb-gutter-lg">
          <div className="max-w-[820px] mx-auto flex flex-col gap-gutter-lg sm:gap-gutter-xl">
            {/* TAB 1: VOICE STAGE & LIVE CAPTIONS (Always mounted; toggled via CSS on < 640px) */}
            <section
              id="voice-stage"
              aria-label="Atmospheric Voice Stage"
              className={`${mobileTab === 'pass' ? 'hidden sm:flex' : 'flex'} flex-col gap-gutter-lg`}
            >
              {/* Open Atmospheric Orb Stage with Editorial Flanking Micro-Copy */}
              <div className="relative py-1 sm:py-gutter-sm flex flex-col items-center">
                {/* Upper-left editorial flanking micro-copy */}
                <div className="hidden sm:flex w-full justify-start mb-1">
                  <span
                    className={`font-label text-label-sm uppercase tracking-widest ${
                      isSpeaking ? 'text-primary' : isListening ? 'text-on-success-container' : 'text-on-surface-muted'
                    }`}
                  >
                    {topStageCopy}
                  </span>
                </div>

                {/* Exact Stitch Champagne-Gold Orbital Voice Orb */}
                <VoiceOrb voiceState={voiceState} audioLevel={audioLevel} onPress={toggleVoice} />

                {/* Lower-right editorial status line */}
                <div className="hidden sm:flex w-full justify-end mt-1">
                  <div className="inline-flex items-center gap-2">
                    <span
                      className={`rounded-full ${
                        isSpeaking
                          ? 'w-2 h-2 bg-primary animate-pulse'
                          : isListening
                            ? 'w-2 h-2 bg-emerald-dot animate-pulse'
                            : isThinking
                              ? 'w-2 h-2 bg-primary'
                              : 'w-1.5 h-1.5 bg-emerald-dot'
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={`font-telugu text-telugu-sm ${
                        isSpeaking ? 'text-primary' : isListening ? 'text-on-success-container' : 'text-on-surface-muted'
                      }`}
                    >
                      {isSpeaking
                        ? 'చెబుతున్నాను • AI Speaking...'
                        : isListening
                          ? 'వింటున్నాను • Listening...'
                          : isThinking
                            ? 'ఆలోచిస్తున్నాను • Thinking...'
                            : 'మాట్లాడండి • Listening Ready'}
                    </span>
                  </div>
                </div>

                {/* Frosted Mic Pill + Borderless Audio Controls */}
                <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-gutter-sm mt-2">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute voice output' : 'Mute voice output'}
                    className={`inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full transition-colors cursor-pointer ${
                      isMuted
                        ? 'bg-warning-container text-primary'
                        : 'bg-white/[0.04] text-on-surface-muted hover:text-on-surface hover:bg-white/10'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px] sm:text-[18px]" aria-hidden="true">
                      {isMuted ? 'volume_off' : 'volume_up'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleVoice}
                    className={`smoked-glass border rounded-full px-3.5 sm:px-4 py-1.5 sm:py-2 inline-flex items-center gap-2 text-gold-core transition-colors duration-200 cursor-pointer ${
                      isSpeaking
                        ? 'border-primary/45 shadow-[0_0_28px_rgba(245,208,118,0.24)] hover:border-primary/70'
                        : isListening
                          ? 'border-emerald-dot/50 shadow-[0_0_24px_rgba(52,211,153,0.22)]'
                          : 'border-primary/35 shadow-[0_0_24px_rgba(245,208,118,0.18)] hover:border-primary/60 hover:bg-white/10'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[16px] sm:text-[18px] ${
                        isListening ? 'text-emerald-dot' : 'text-primary'
                      }`}
                      aria-hidden="true"
                    >
                      mic
                    </span>
                    <span className="font-telugu text-telugu-sm whitespace-nowrap">
                      {isListening
                        ? 'వింటున్నాను • Listening...'
                        : 'మాట్లాడండి • Tap to Speak'}
                    </span>
                    {(isSpeaking || isListening) && (
                      <span
                        className="flex items-center gap-1 h-4 pl-1 border-l border-white/15"
                        aria-label="Live voice waveform"
                      >
                        <span
                          className={`wave-bar w-0.5 rounded-full ${isListening ? 'bg-emerald-dot' : 'bg-primary'}`}
                          style={{ height: `${Math.round(6 + audioLevel * 10)}px` }}
                        />
                        <span
                          className={`wave-bar w-0.5 rounded-full ${isListening ? 'bg-on-success-container' : 'bg-gold-core'}`}
                          style={{ height: `${Math.round(9 + audioLevel * 7)}px`, animationDelay: '0.15s' }}
                        />
                        <span
                          className={`wave-bar w-0.5 rounded-full ${isListening ? 'bg-emerald-dot' : 'bg-primary'}`}
                          style={{ height: `${Math.round(7 + audioLevel * 9)}px`, animationDelay: '0.3s' }}
                        />
                        <span
                          className={`wave-bar w-0.5 rounded-full ${isListening ? 'bg-on-success-container' : 'bg-gold-core'}`}
                          style={{ height: `${Math.round(10 + audioLevel * 6)}px`, animationDelay: '0.45s' }}
                        />
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={replayResponse}
                    aria-label="Replay last response"
                    className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/[0.04] text-on-surface-muted hover:text-on-surface hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px] sm:text-[18px]" aria-hidden="true">
                      replay
                    </span>
                  </button>
                </div>
              </div>

              {/* Subtle Inline Bilingual Mic / Voice Error Banner (Above Captions) */}
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-md bg-warning-container/90 border border-primary/35 px-3.5 py-2.5 flex items-start justify-between gap-3"
                >
                  <p className="font-telugu text-telugu-sm text-gold-core text-pretty">{errorMsg}</p>
                  <button
                    type="button"
                    onClick={() => setErrorMsg(null)}
                    aria-label="Dismiss error"
                    className="text-on-surface-muted hover:text-on-surface shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>
              )}

              {/* OPEN LIVE SYNCED TELUGU CAPTIONS (No Card Boxes, No Bubbles) */}
              <div className="border-t border-white/10 pt-gutter-md sm:pt-gutter-lg flex flex-col gap-gutter-md">
                <div className="hidden sm:flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-sm uppercase tracking-widest text-on-surface-muted">
                    LIVE SYNCED CAPTIONS
                  </span>
                  <button
                    id="subtitles-toggle-btn"
                    type="button"
                    onClick={() => setShowSubtitles((prev) => !prev)}
                    aria-pressed={showSubtitles}
                    className={`inline-flex items-center gap-1.5 font-label text-label-sm cursor-pointer transition-colors ${
                      showSubtitles ? 'text-gold-core' : 'text-on-surface-subtle hover:text-primary'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">
                      subtitles
                    </span>
                    <span id="subtitles-toggle-label">
                      {showSubtitles ? 'Hide English Subtitles' : 'Show English Subtitles'}
                    </span>
                  </button>
                </div>

                {/* User Utterance (Open right-aligned typography) */}
                <div className="flex flex-col items-end text-right gap-1">
                  <span className="font-label text-label-sm uppercase tracking-widest text-on-surface-muted">
                    YOU
                  </span>
                  <p
                    className={`max-w-[92%] sm:max-w-[88%] ${
                      language === 'te' ? 'font-telugu text-telugu-sm sm:text-telugu-md' : 'font-body text-body-md'
                    } text-on-surface-subtle text-pretty`}
                  >
                    {userDisplayText}
                  </p>
                  {language !== 'en' && showSubtitles && (
                    <p className="max-w-[88%] font-body text-body-md text-on-surface-muted text-pretty">
                      &ldquo;{profile.userUtterance.en}&rdquo;
                    </p>
                  )}
                </div>

                {/* AI Response (Open editorial left-accented typography) */}
                <div
                  className={`border-l-2 ${
                    isSpeaking ? 'border-primary' : 'border-primary/60'
                  } pl-3 sm:pl-gutter-md flex flex-col gap-1.5`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`${isSpeaking ? 'w-2 h-2' : 'w-1.5 h-1.5'} rounded-full bg-primary animate-pulse`}
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-sm uppercase tracking-widest text-primary">
                      {isSpeaking ? 'AI SPEAKING...' : isThinking ? 'THINKING...' : 'RYTHUVAANI AI'}
                    </span>
                  </div>
                  <p
                    className={`${
                      language === 'te' ? 'font-telugu text-telugu-md sm:text-telugu-lg' : 'font-body text-body-lg font-medium'
                    } text-on-surface text-pretty`}
                  >
                    {aiDisplayText}
                  </p>
                  {language !== 'en' && showSubtitles && (
                    <p className="font-body text-body-md text-on-surface-muted text-pretty">
                      &ldquo;{profile.aiResponse.en}&rdquo;
                    </p>
                  )}
                </div>

                {/* Minimal Underline Text Input + 3 Demo Preset Chips */}
                <div className="pt-1 sm:pt-2 pb-1 sm:pb-gutter-md flex flex-col gap-gutter-sm">
                  <form
                    onSubmit={handleSubmit}
                    className="flex items-center gap-2 sm:gap-3 border-b border-white/15 pb-2 focus-within:border-primary/60"
                  >
                    <label htmlFor="gold-text-input" className="sr-only">
                      Type here
                    </label>
                    <input
                      id="gold-text-input"
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      disabled={isThinking}
                      placeholder="లేదా ఇక్కడ టైప్ చేయండి / Type here..."
                      className="w-full border-0 bg-transparent p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:ring-0 disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={isThinking || !inputValue.trim()}
                      aria-label="Send message"
                      className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-primary text-on-primary flex items-center justify-center hover:bg-gold-core disabled:opacity-45 transition-colors duration-200 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px] sm:text-[18px]" aria-hidden="true">
                        arrow_upward
                      </span>
                    </button>
                  </form>

                  <div className="flex flex-wrap items-center gap-gutter-md pt-2 pb-2">
                    {FARMER_PRESETS.map((preset) => {
                      const isActive = activePresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={`font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                            isActive
                              ? 'text-gold-core underline underline-offset-4 decoration-primary/50'
                              : 'text-on-surface-muted hover:text-on-surface'
                          }`}
                        >
                          {preset.chipLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* DESKTOP STACKED RSK COUNTER PASS (Always visible >= 640px) */}
            <div className="hidden sm:block">
              <RskCounterPassSection
                profile={profile}
                language={language}
                onOpenFullPass={() => setPassOpen(true)}
                onShareWhatsApp={handleShareWhatsApp}
                onPrint={handlePrint}
              />
            </div>

            {/* MOBILE TAB 2: PASS (Always mounted in DOM; toggled via CSS on < 640px) */}
            <div className={`${mobileTab === 'pass' ? 'block' : 'hidden'} sm:hidden`}>
              <RskCounterPassSection
                profile={profile}
                language={language}
                onOpenFullPass={() => setPassOpen(true)}
                onShareWhatsApp={handleShareWhatsApp}
                onPrint={handlePrint}
                compactMobile
              />
            </div>

            {/* Mobile inline disclaimer */}
            <p className="sm:hidden text-center font-body text-label-sm text-on-surface-muted">
              Preparation aid only • Never asks for or stores Aadhaar, Bank Account, or OTP.
            </p>
          </div>
        </main>

        {/* DESKTOP FOOTER */}
        <footer className="hidden sm:block w-full py-gutter-md px-gutter-md text-center no-print">
          <p className="font-body text-label-sm text-on-surface-muted">
            Preparation aid only • Never asks for or stores Aadhaar, Bank Account, or OTP.
          </p>
        </footer>
      </div>

      {/* MOBILE FROSTED 2-TAB BOTTOM BAR (< 640px) */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-0 inset-x-0 z-30 smoked-glass border-t border-white/12 px-gutter-md py-2 flex items-center gap-2 no-print"
      >
        <button
          id="btn-tab-voice"
          type="button"
          onClick={() => setMobileTab('voice')}
          className={`flex-1 rounded-full py-2 flex items-center justify-center gap-1.5 font-telugu text-telugu-sm cursor-pointer transition-colors border ${
            mobileTab === 'voice'
              ? 'bg-white/10 border-white/15 text-on-surface'
              : 'bg-transparent border-transparent text-on-surface-muted'
          }`}
        >
          <span
            className={`material-symbols-outlined text-[16px] ${mobileTab === 'voice' ? 'text-primary' : ''}`}
            aria-hidden="true"
          >
            mic
          </span>
          <span className="whitespace-nowrap">Voice • మాట్లాడండి</span>
        </button>
        <button
          id="btn-tab-pass"
          type="button"
          onClick={() => setMobileTab('pass')}
          className={`flex-1 rounded-full py-2 flex items-center justify-center gap-1.5 font-telugu text-telugu-sm cursor-pointer transition-colors border ${
            mobileTab === 'pass'
              ? 'bg-white/10 border-white/15 text-on-surface'
              : 'bg-transparent border-transparent text-on-surface-muted'
          }`}
        >
          <span
            className={`material-symbols-outlined text-[16px] ${mobileTab === 'pass' ? 'text-primary' : ''}`}
            aria-hidden="true"
          >
            badge
          </span>
          <span className="whitespace-nowrap">Pass • పాస్</span>
          {profile.actionsNeededCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_#F5D076]" aria-hidden="true" />
          )}
        </button>
      </nav>

      {/* SCREEN 4: DARK FULL-SCREEN RSK COUNTER PASS OVERLAY (keeps voice alive underneath) */}
      {passOpen && (
        <FullScreenPass
          profile={profile}
          onClose={() => setPassOpen(false)}
          onShareWhatsApp={handleShareWhatsApp}
          onPrint={handlePrint}
        />
      )}

      {/* SLIDE-OVER 2-TAB AGENT TRACE & RULES DRAWER */}
      <AgentTraceDrawer
        open={traceOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setTraceOpen(false)}
        traceState={traceState}
        profile={profile}
        voiceState={voiceState}
        audioLevel={audioLevel}
        voiceSource={voiceSource}
        onVoiceSourceChange={setVoiceSource}
        onSetVoiceState={setManualVoiceState}
      />

      {/* Toast confirmation */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 smoked-glass border border-primary/40 rounded-full px-5 py-2.5 font-label text-label-sm text-gold-core shadow-2xl max-w-[92vw] truncate"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
