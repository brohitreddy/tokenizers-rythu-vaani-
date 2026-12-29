import { SCHEME_RULES } from '../data/presets';
import type { VoiceSource } from '../hooks/useVoiceAgent';
import type { AgentTraceState, FarmerProfile, VoiceState } from '../types';

export type DrawerTab = 'trace' | 'schemes';

interface AgentTraceDrawerProps {
  open: boolean;
  activeTab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
  onClose: () => void;
  traceState: AgentTraceState;
  profile: FarmerProfile;
  voiceState: VoiceState;
  audioLevel: number;
  voiceSource: VoiceSource;
  onVoiceSourceChange: (source: VoiceSource) => void;
  onSetVoiceState: (state: VoiceState) => void;
}

export function AgentTraceDrawer({
  open,
  activeTab,
  onTabChange,
  onClose,
  traceState,
  profile,
  voiceState,
  audioLevel,
  voiceSource,
  onVoiceSourceChange,
  onSetVoiceState,
}: AgentTraceDrawerProps) {
  if (!open) return null;

  const landCategory =
    profile.landTypeKey === 'tenant_koulu'
      ? 'tenant'
      : profile.landTypeKey === 'owner_large'
        ? 'large'
        : 'owner';

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] no-print"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id="agent-trace-drawer"
        aria-label="Agent Trace and Rules"
        className="fixed inset-y-0 right-0 z-50 w-full max-w-[400px] smoked-glass border-l border-white/12 p-gutter-lg flex flex-col gap-gutter-md overflow-y-auto shadow-2xl no-print screen-enter"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-gutter-sm">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
            <span className="font-label text-label-lg uppercase tracking-widest text-on-surface">
              AGENT TRACE &amp; RULES
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Agent Trace"
            className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* 2-Tab Segmented Switch */}
        <div
          role="tablist"
          aria-label="Agent trace sections"
          className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] p-1 border border-white/10"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'trace'}
            onClick={() => onTabChange('trace')}
            className={`flex-1 rounded-full px-3 py-1.5 font-label text-label-sm uppercase tracking-widest transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'trace'
                ? 'bg-white/10 text-gold-core'
                : 'text-on-surface-muted hover:text-on-surface'
            }`}
          >
            Live Trace
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'schemes'}
            onClick={() => onTabChange('schemes')}
            className={`flex-1 rounded-full px-3 py-1.5 font-label text-label-sm uppercase tracking-widest transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'schemes'
                ? 'bg-white/10 text-gold-core'
                : 'text-on-surface-muted hover:text-on-surface'
            }`}
          >
            Schemes
          </button>
        </div>

        {activeTab === 'trace' ? (
          <div className="flex flex-col gap-gutter-md">
            {/* Zero-PII Shield */}
            <div className="inline-flex items-center gap-1.5 self-start rounded-full bg-success-container border border-emerald-dot/30 px-3 py-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-dot" aria-hidden="true" />
              <span className="font-label text-label-sm text-on-success-container">
                ZERO-PII GUARDRAIL ACTIVE
              </span>
            </div>

            {typeof traceState.redactedCount === 'number' && traceState.redactedCount > 0 && (
              <div className="rounded-md bg-warning-container/80 border border-primary/30 px-3 py-2 font-body text-label-sm text-gold-core">
                Masked {traceState.redactedCount} sensitive digit sequence
                {traceState.redactedCount > 1 ? 's' : ''} before display.
              </div>
            )}

            {/* Voice Source Toggle: Demo (Mock) | Live (Backend) */}
            <div className="rounded-md bg-background/80 border border-white/10 p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm uppercase tracking-widest text-primary">
                  Voice Source
                </span>
                <span className="font-label text-label-sm text-on-surface-muted">
                  {voiceSource === 'live' ? 'HTTP Backend' : 'Local Presets'}
                </span>
              </div>
              <div
                role="group"
                aria-label="Voice source mode"
                className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] p-1 border border-white/10"
              >
                <button
                  type="button"
                  onClick={() => onVoiceSourceChange('demo')}
                  aria-pressed={voiceSource === 'demo'}
                  className={`flex-1 rounded-full px-3 py-1.5 font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                    voiceSource === 'demo'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-muted hover:text-on-surface'
                  }`}
                >
                  Demo (Mock)
                </button>
                <button
                  type="button"
                  onClick={() => onVoiceSourceChange('live')}
                  aria-pressed={voiceSource === 'live'}
                  className={`flex-1 rounded-full px-3 py-1.5 font-label text-label-sm transition-colors cursor-pointer whitespace-nowrap ${
                    voiceSource === 'live'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-muted hover:text-on-surface'
                  }`}
                >
                  Live (Backend)
                </button>
              </div>
            </div>

            {/* Voice State & Quick Test Buttons */}
            <div className="rounded-md bg-background/80 border border-white/10 p-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm uppercase tracking-widest text-primary">
                  Voice State
                </span>
                <span className="font-label text-label-sm text-on-surface tabular-nums">
                  {voiceState.toUpperCase()} · lvl {audioLevel.toFixed(2)}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    voiceState === 'listening' ? 'bg-emerald-dot' : 'bg-primary'
                  }`}
                  style={{ width: `${Math.round(audioLevel * 100)}%` }}
                />
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1">
                {(
                  [
                    { id: 'idle', label: 'Idle' },
                    { id: 'listening', label: 'Listening' },
                    { id: 'speaking', label: 'Speaking' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSetVoiceState(item.id)}
                    className={`rounded-full py-1.5 font-label text-label-sm border transition-colors cursor-pointer ${
                      voiceState === item.id
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-white/[0.04] text-on-surface-subtle border-white/10 hover:border-primary/40'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live State JSON */}
            <div className="rounded-md bg-background/80 border border-white/10 p-3 font-body text-label-sm text-on-surface-subtle">
              <div className="text-primary mb-1 uppercase tracking-widest">Live State JSON</div>
              <pre className="whitespace-pre-wrap text-[12px] leading-5 text-on-surface-muted font-mono">
                {JSON.stringify(
                  {
                    village: traceState.village,
                    landType: traceState.landType,
                    crop: traceState.crop,
                    riskFlags: traceState.riskFlags,
                    piiStored: false,
                  },
                  null,
                  2
                )}
              </pre>
            </div>

            {/* Detected Blockers */}
            <div className="rounded-md bg-background/80 border border-white/10 p-3 flex flex-col gap-1.5">
              <div className="font-label text-label-sm uppercase tracking-widest text-primary">
                Detected Blockers
              </div>
              <p className="font-body text-body-md text-on-surface-subtle">
                {profile.blockersSummary}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="font-label text-label-sm uppercase tracking-widest text-primary">
              schemes.json (4 AP Rules)
            </div>
            {SCHEME_RULES.map((rule, idx) => {
              const isMatched =
                profile.matchedSchemes.some((m) =>
                  rule.name.toLowerCase().includes(m.toLowerCase()) ||
                  m.toLowerCase().includes(rule.name.toLowerCase())
                ) || rule.eligibleFor.includes(landCategory);

              return (
                <div
                  key={rule.id}
                  className="rounded-md bg-background/80 border border-white/10 p-3.5 flex flex-col gap-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-title text-title-md text-on-surface">
                        {idx + 1}. {rule.name}
                      </div>
                      <div className="font-telugu text-telugu-sm text-primary">{rule.nameTe}</div>
                    </div>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${
                        isMatched ? 'bg-emerald-dot' : 'bg-on-surface-muted'
                      }`}
                      title={isMatched ? 'Matched for current profile' : 'Verify eligibility'}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="font-body text-body-md text-on-surface-subtle">{rule.summary}</p>
                  <div className="pt-1 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 font-label text-label-sm text-on-surface-muted">
                    <span className="text-gold-core">{rule.requirement}</span>
                    <span>{rule.portal}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </aside>
    </>
  );
}
