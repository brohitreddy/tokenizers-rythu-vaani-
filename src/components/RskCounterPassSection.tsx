import { useState } from 'react';
import { SCHEME_RULES } from '../data/presets';
import type { FarmerProfile, LanguageMode } from '../types';
import { buildQrPayload, getWhatsAppShareUrl } from '../utils/share';
import { QrCodeSvg } from './QrCodeSvg';

interface RskCounterPassSectionProps {
  profile: FarmerProfile;
  language: LanguageMode;
  onOpenFullPass: () => void;
  onShareWhatsApp: () => void;
  onPrint: () => void;
  compactMobile?: boolean;
}

export function RskCounterPassSection({
  profile,
  language,
  onOpenFullPass,
  onShareWhatsApp,
  onPrint,
  compactMobile = false,
}: RskCounterPassSectionProps) {
  const [selectedSchemeName, setSelectedSchemeName] = useState<string | null>(null);

  const activeSchemeDetail = selectedSchemeName
    ? SCHEME_RULES.find(
        (s) =>
          s.name.toLowerCase().includes(selectedSchemeName.toLowerCase()) ||
          selectedSchemeName.toLowerCase().includes(s.name.toLowerCase())
      )
    : null;

  const qrPayload = buildQrPayload(profile);
  const whatsAppUrl = getWhatsAppShareUrl(profile);

  const actionsLabel =
    profile.actionsNeededCount === 0
      ? 'Ready for RSK'
      : profile.actionsNeededCount === 1
        ? '1 Action Needed'
        : `${profile.actionsNeededCount} Actions Needed`;

  const mobileActionsLabel =
    profile.actionsNeededCount === 0
      ? 'Ready'
      : profile.actionsNeededCount === 1
        ? '1 Action'
        : `${profile.actionsNeededCount} Actions`;

  if (compactMobile) {
    return (
      <section id="tab-pass" className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="font-headline text-label-lg uppercase tracking-widest text-on-surface">
              RSK COUNTER PASS
            </span>
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-primary">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  profile.actionsNeededCount === 0 ? 'bg-emerald-dot' : 'bg-primary'
                }`}
                aria-hidden="true"
              />
              <span>{mobileActionsLabel}</span>
            </span>
          </div>

          {/* Open 2-Column Snapshot Key-Value Grid */}
          <div className="grid grid-cols-2 gap-x-gutter-md gap-y-2.5 pb-gutter-sm border-b border-white/10">
            {profile.snapshot.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2">
                <span
                  className={`font-label text-label-sm truncate ${
                    item.status === 'action' ? 'text-gold-core' : 'text-on-surface'
                  }`}
                >
                  {item.value}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    item.status === 'ok'
                      ? 'bg-emerald-dot'
                      : item.status === 'action'
                        ? 'bg-primary'
                        : 'bg-on-surface-muted'
                  }`}
                  aria-hidden="true"
                />
              </div>
            ))}
          </div>

          {/* Compact Visit Sequencer */}
          <ol className="flex flex-col gap-3">
            {profile.visitSteps.map((step) => (
              <li key={step.step} className="flex items-start gap-2.5">
                <span
                  className={`w-6 h-6 rounded-full font-label text-label-sm flex items-center justify-center shrink-0 border tabular-nums ${
                    step.status === 'action'
                      ? 'bg-warning-container text-primary border-primary/40'
                      : 'bg-success-container text-on-success-container border-emerald-dot/40'
                  }`}
                >
                  {step.step}
                </span>
                <div className="text-body-md text-on-surface">
                  {language === 'te' ? `${step.titleTe} — ${step.descriptionTe}` : `${step.title} — ${step.description}`}
                </div>
              </li>
            ))}
          </ol>

          <div className="flex items-center gap-3 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onOpenFullPass}
              className="flex-1 text-center rounded-full bg-primary text-on-primary py-2 font-label text-label-sm hover:bg-gold-core transition-colors cursor-pointer"
            >
              Full-Screen Pass
            </button>
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onShareWhatsApp()}
              className="px-3 py-2 font-label text-label-sm text-on-surface-subtle hover:text-primary"
            >
              WhatsApp
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <aside id="rsk-counter-pass" aria-label="RSK Counter Pass" className="border-t border-white/10 pt-gutter-xl">
      <div className="flex flex-col gap-gutter-lg">
        <header className="flex flex-wrap items-start justify-between gap-gutter-sm pb-gutter-md border-b border-white/10">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-headline text-label-lg uppercase tracking-widest text-on-surface">
              RSK COUNTER PASS
            </h2>
            <p className="font-telugu text-telugu-sm text-on-surface-muted">రైతు సేవా కేంద్రం పాస్</p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 font-label text-label-sm ${
              profile.actionsNeededCount === 0 ? 'text-on-success-container' : 'text-primary'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                profile.actionsNeededCount === 0 ? 'bg-emerald-dot' : 'bg-primary'
              }`}
              aria-hidden="true"
            />
            <span>{actionsLabel}</span>
          </span>
        </header>

        {/* Open 2-Column Farmer Snapshot Key-Values */}
        <div className="grid grid-cols-2 gap-x-gutter-lg gap-y-gutter-md pb-gutter-md border-b border-white/10">
          {profile.snapshot.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between gap-2">
              <div>
                <div
                  className={`font-label text-label-sm ${
                    item.status === 'action' ? 'text-primary' : 'text-on-surface-muted'
                  }`}
                >
                  {item.label}
                </div>
                <div
                  className={`font-body text-body-md ${
                    item.status === 'action' ? 'text-gold-core' : 'text-on-surface'
                  }`}
                >
                  {item.value}
                </div>
              </div>
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  item.status === 'ok'
                    ? 'bg-emerald-dot'
                    : item.status === 'action'
                      ? 'bg-primary'
                      : 'bg-on-surface-muted'
                }`}
                title={item.status === 'ok' ? 'Verified' : item.status === 'action' ? 'Action Needed' : 'Pending'}
                aria-hidden="true"
              />
            </div>
          ))}
        </div>

        {/* Ordered Vertical Visit Sequencer */}
        <div className="flex flex-col gap-gutter-sm">
          <h3 className="font-label text-label-sm uppercase tracking-widest text-on-surface-muted">
            ORDERED VISIT SEQUENCER
          </h3>
          <ol className="flex flex-col gap-gutter-md pl-1">
            {profile.visitSteps.map((step, idx) => {
              const isLast = idx === profile.visitSteps.length - 1;
              return (
                <li key={step.step} className="flex items-start gap-gutter-md">
                  <div className="flex flex-col items-center">
                    <span
                      className={`w-7 h-7 rounded-full border font-label text-label-sm flex items-center justify-center tabular-nums ${
                        step.status === 'action'
                          ? 'bg-warning-container text-primary border-primary/40'
                          : 'bg-success-container text-on-success-container border-emerald-dot/40'
                      }`}
                    >
                      {step.step}
                    </span>
                    {!isLast && <span className="w-px h-8 bg-white/15 mt-1" aria-hidden="true" />}
                  </div>
                  <div className="flex-1">
                    <div className="font-title text-title-md text-on-surface">{step.title}</div>
                    <p className="font-body text-body-md text-on-surface-subtle">{step.description}</p>
                    <p className="font-telugu text-telugu-sm text-on-surface-muted mt-0.5">{step.descriptionTe}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Matched Schemes Strip */}
        <div
          id="schemes-strip"
          className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-white/10 border-l-2 border-l-primary pl-4 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent py-2.5"
        >
          <span className="font-label text-label-sm uppercase tracking-widest text-primary">
            MATCHED SCHEMES
          </span>
          <div className="flex flex-wrap items-baseline gap-x-gutter-lg gap-y-2">
            {profile.matchedSchemes.map((schemeName, idx) => {
              const isSelected = selectedSchemeName === schemeName;
              const isLead = idx === 0 && !selectedSchemeName;
              return (
                <button
                  key={schemeName}
                  type="button"
                  onClick={() => setSelectedSchemeName(isSelected ? null : schemeName)}
                  className={`font-body text-body-md transition-colors cursor-pointer text-left ${
                    isSelected || isLead
                      ? 'text-gold-core underline underline-offset-4 decoration-primary/60'
                      : idx < 3
                        ? 'text-on-surface hover:text-gold-core'
                        : 'text-on-surface-subtle hover:text-gold-core'
                  }`}
                >
                  {schemeName}
                </button>
              );
            })}
          </div>

          {activeSchemeDetail && (
            <div className="mt-2 pt-2 border-t border-white/10 flex flex-col gap-1 text-body-md">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-telugu text-telugu-sm text-gold-core">{activeSchemeDetail.nameTe}</span>
                <span className="font-label text-label-sm text-on-surface-muted">
                  Portal: {activeSchemeDetail.portal} · Helpline: {activeSchemeDetail.helpline}
                </span>
              </div>
              <p className="text-on-surface-subtle text-body-md">
                {language === 'te' ? activeSchemeDetail.summaryTe : activeSchemeDetail.summary}
              </p>
            </div>
          )}
        </div>

        {/* Bottom Row: Real Scannable QR + Full-Screen Pass + WhatsApp + Print */}
        <footer className="pt-gutter-md border-t border-white/10 flex flex-wrap items-center justify-between gap-gutter-sm no-print">
          <button
            type="button"
            onClick={onOpenFullPass}
            className="shrink-0 p-1 rounded-sm bg-card-ivory cursor-pointer hover:shadow-[0_0_16px_rgba(245,208,118,0.3)] transition-shadow"
            title={`View Full-Screen RSK Counter Pass (${profile.passCode})`}
          >
            <QrCodeSvg value={qrPayload} size={38} label={`RSK Counter QR ${profile.passCode}`} />
          </button>
          <div className="flex flex-wrap items-center gap-gutter-md">
            <button
              type="button"
              onClick={onOpenFullPass}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary text-on-primary px-4 py-2 font-label text-label-sm hover:bg-gold-core transition-colors duration-200 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                fullscreen
              </span>
              <span>Full-Screen Pass</span>
            </button>
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onShareWhatsApp()}
              className="font-label text-label-sm text-on-surface-subtle hover:text-primary transition-colors"
            >
              WhatsApp
            </a>
            <button
              type="button"
              onClick={onPrint}
              aria-label="Print RSK Counter Pass"
              className="inline-flex items-center justify-center w-8 h-8 text-on-surface-muted hover:text-on-surface transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                print
              </span>
            </button>
          </div>
        </footer>
      </div>
    </aside>
  );
}
