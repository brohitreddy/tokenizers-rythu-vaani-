import type { VoiceState } from '../types';

interface VoiceOrbProps {
  voiceState: VoiceState;
  audioLevel: number;
  onPress: () => void;
}

export function VoiceOrb({ voiceState, audioLevel, onPress }: VoiceOrbProps) {
  const isSpeaking = voiceState === 'speaking';
  const isListening = voiceState === 'listening';
  const isThinking = voiceState === 'thinking';
  const isActive = isSpeaking || isListening;

  const orbitClass = isSpeaking
    ? 'gold-orbital-active'
    : isListening || isThinking
      ? 'gold-orbital-listening'
      : 'gold-orbital-idle';

  const ringDriftClass = isSpeaking
    ? 'ring-drift-speaking'
    : isListening
      ? 'ring-drift-listening'
      : 'ring-drift-idle';

  const ariaLabel = isSpeaking
    ? 'AI Speaking — Tap to switch to listening'
    : isListening
      ? 'Listening — Tap to trigger response'
      : isThinking
        ? 'Preparing response'
        : 'Tap to Speak — Start voice interaction';

  const dotDuration = isSpeaking ? '6.5s' : isListening ? '9s' : '16s';

  const glowScale = 1 + audioLevel * (isSpeaking ? 0.1 : 0.06);

  return (
    <button
      id="VOICE_ORB_CANVAS_SLOT"
      data-slot="VOICE_ORB_CANVAS_SLOT"
      type="button"
      onClick={onPress}
      aria-label={ariaLabel}
      className="relative w-[200px] h-[200px] sm:w-[260px] sm:h-[260px] flex items-center justify-center group transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded-full cursor-pointer"
    >
      {/* Subtle fading sonar pulse rings during active voice states */}
      {isActive && (
        <>
          <span
            className={`sonar-ring-1 pointer-events-none absolute inset-4 rounded-full border ${
              isListening ? 'border-emerald-dot/45' : 'border-primary/45'
            }`}
            aria-hidden="true"
          />
          <span
            className={`sonar-ring-2 pointer-events-none absolute inset-4 rounded-full border ${
              isListening ? 'border-emerald-dot/30' : 'border-gold-core/35'
            }`}
            aria-hidden="true"
          />
        </>
      )}

      {/* Exact Stitch Champagne-Gold Orbital SVG */}
      <svg
        viewBox="0 0 260 260"
        className={`${orbitClass} w-full h-full pointer-events-none overflow-visible transition-transform duration-150`}
        style={{ transform: isActive ? `scale(${glowScale.toFixed(3)})` : undefined }}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={isSpeaking ? 'goldActiveGlow' : 'goldOrbGlow'} cx="50%" cy="50%" r="50%">
            {isSpeaking ? (
              <>
                <stop offset="0%" stopColor="#FFF6D6" stopOpacity="0.65" />
                <stop offset="38%" stopColor="#F5D076" stopOpacity="0.32" />
                <stop offset="72%" stopColor="#D4A143" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#0D1014" stopOpacity="0" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#FFF6D6" stopOpacity={isListening ? '0.54' : '0.45'} />
                <stop offset="32%" stopColor={isListening ? '#34D399' : '#F5D076'} stopOpacity={isListening ? '0.2' : '0.22'} />
                <stop offset="68%" stopColor="#D4A143" stopOpacity={isListening ? '0.12' : '0.08'} />
                <stop offset="100%" stopColor="#0D1014" stopOpacity="0" />
              </>
            )}
          </radialGradient>

          {/* Exact orbital motion paths for animated glowing dots */}
          <path
            id="orbitPath1"
            d="M 26,130 A 104,38 0 1,0 234,130 A 104,38 0 1,0 26,130"
          />
          <path
            id="orbitPath2"
            d="M 32,130 A 98,44 0 1,0 228,130 A 98,44 0 1,0 32,130"
          />
          <path
            id="orbitPath3"
            d="M 46,130 A 84,28 0 1,0 214,130 A 84,28 0 1,0 46,130"
          />
        </defs>

        <circle
          cx="130"
          cy="130"
          r={isSpeaking ? 128 : 126}
          fill={`url(#${isSpeaking ? 'goldActiveGlow' : 'goldOrbGlow'})`}
        />

        {/* Concentric tilted orbital rings (exact Stitch geometry with gentle drift) */}
        <g className={ringDriftClass}>
          <g transform="rotate(-24 130 130)">
            <ellipse
              cx="130"
              cy="130"
              rx={isSpeaking ? 112 : 104}
              ry={isSpeaking ? 44 : 38}
              fill="none"
              stroke={isSpeaking ? '#FFF6D6' : isListening ? '#34D399' : '#F5D076'}
              strokeOpacity={isSpeaking ? 0.88 : isListening ? 0.68 : 0.58}
              strokeWidth={isSpeaking ? 2 : 1.4}
            />
            <circle r={isSpeaking ? 4 : 3} fill="#FFF6D6">
              <animateMotion dur={dotDuration} repeatCount="indefinite" begin="-1.5s">
                <mpath href="#orbitPath1" />
              </animateMotion>
            </circle>
          </g>

          <g transform="rotate(32 130 130)">
            <ellipse
              cx="130"
              cy="130"
              rx={isSpeaking ? 106 : 98}
              ry={isSpeaking ? 50 : 44}
              fill="none"
              stroke={isSpeaking ? '#F5D076' : '#D4A143'}
              strokeOpacity={isSpeaking ? 0.82 : 0.72}
              strokeWidth={isSpeaking ? 1.9 : 1.5}
            />
            <circle r={isSpeaking ? 4.5 : 3.5} fill="#F5D076">
              <animateMotion dur={dotDuration} repeatCount="indefinite" begin="-4s">
                <mpath href="#orbitPath2" />
              </animateMotion>
            </circle>
          </g>

          <g transform="rotate(74 130 130)">
            <ellipse
              cx="130"
              cy="130"
              rx={isSpeaking ? 92 : 84}
              ry={isSpeaking ? 34 : 28}
              fill="none"
              stroke={isSpeaking ? '#D4A143' : '#FFF6D6'}
              strokeOpacity={isSpeaking ? 0.78 : 0.52}
              strokeWidth={isSpeaking ? 1.7 : 1.2}
            />
            <circle r={isSpeaking ? 3.5 : 2.5} fill={isListening ? '#34D399' : '#D4A143'}>
              <animateMotion dur={dotDuration} repeatCount="indefinite" begin="-7s">
                <mpath href="#orbitPath3" />
              </animateMotion>
            </circle>
          </g>

          <ellipse
            cx="130"
            cy="130"
            rx={isSpeaking ? 72 : 66}
            ry={isSpeaking ? 58 : 52}
            transform="rotate(-12 130 130)"
            fill="none"
            stroke={isSpeaking ? '#FFF6D6' : '#F5D076'}
            strokeOpacity={isSpeaking ? 0.62 : 0.4}
            strokeWidth={isSpeaking ? 1.4 : 1.1}
          />
        </g>

        {/* Exact Stitch anchor orbital particle dots */}
        <circle cx={isSpeaking ? 40 : 46} cy={isSpeaking ? 170 : 166} r={isSpeaking ? 4 : 3} fill="#FFF6D6" fillOpacity="0.85" />
        <circle cx={isSpeaking ? 220 : 214} cy={isSpeaking ? 90 : 94} r={isSpeaking ? 4.5 : 3.5} fill="#F5D076" fillOpacity="0.85" />
        <circle cx={isSpeaking ? 194 : 188} cy={isSpeaking ? 192 : 186} r={isSpeaking ? 3.5 : 2.5} fill="#D4A143" fillOpacity="0.85" />
        <circle cx={isSpeaking ? 66 : 72} cy={isSpeaking ? 68 : 74} r={isSpeaking ? 3.5 : 2.5} fill={isListening ? '#34D399' : '#FFF6D6'} fillOpacity="0.85" />
      </svg>

      {/* Center Core Disc */}
      {isSpeaking ? (
        <div
          className="absolute z-10 w-16 h-16 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-[0_0_32px_rgba(245,208,118,0.55)] transition-transform duration-150"
          style={{ transform: `scale(${(1 + audioLevel * 0.08).toFixed(3)})` }}
        >
          <span className="flex items-center gap-1 h-6" aria-hidden="true">
            <span className="wave-bar w-1 rounded-full bg-on-primary" style={{ height: `${Math.round(10 + audioLevel * 12)}px` }} />
            <span className="wave-bar w-1 rounded-full bg-on-primary" style={{ height: `${Math.round(16 + audioLevel * 10)}px`, animationDelay: '0.15s' }} />
            <span className="wave-bar w-1 rounded-full bg-on-primary" style={{ height: `${Math.round(12 + audioLevel * 13)}px`, animationDelay: '0.3s' }} />
            <span className="wave-bar w-1 rounded-full bg-on-primary" style={{ height: `${Math.round(14 + audioLevel * 9)}px`, animationDelay: '0.45s' }} />
          </span>
        </div>
      ) : isListening ? (
        <div
          className="absolute z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-surface/90 border border-emerald-dot/65 text-gold-core flex items-center justify-center shadow-[0_0_28px_rgba(52,211,153,0.34)] transition-transform duration-150"
          style={{ transform: `scale(${(1 + audioLevel * 0.06).toFixed(3)})` }}
        >
          <span
            className="material-symbols-outlined text-[22px] sm:text-[26px] text-emerald-dot"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            mic
          </span>
        </div>
      ) : isThinking ? (
        <div className="absolute z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-surface/95 border border-primary/50 text-primary flex items-center justify-center shadow-[0_0_24px_rgba(245,208,118,0.3)]">
          <span className="material-symbols-outlined text-[22px] sm:text-[24px] animate-spin" aria-hidden="true">
            progress_activity
          </span>
        </div>
      ) : (
        <div className="absolute z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-surface/90 border border-primary/40 text-gold-core flex items-center justify-center shadow-[0_0_24px_rgba(245,208,118,0.28)]">
          <span
            className="material-symbols-outlined text-[22px] sm:text-[26px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            mic
          </span>
        </div>
      )}
    </button>
  );
}
