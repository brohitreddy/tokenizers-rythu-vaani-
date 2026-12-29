import type { FarmerProfile } from '../types';
import { buildQrPayload, getWhatsAppShareUrl } from '../utils/share';
import { AmbientDust } from './AmbientDust';
import { QrCodeSvg } from './QrCodeSvg';

interface FullScreenPassProps {
  profile: FarmerProfile;
  onClose: () => void;
  onShareWhatsApp: () => void;
  onPrint: () => void;
}

export function FullScreenPass({
  profile,
  onClose,
  onShareWhatsApp,
  onPrint,
}: FullScreenPassProps) {
  const qrPayload = buildQrPayload(profile);
  const whatsAppUrl = getWhatsAppShareUrl(profile);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen RSK Counter Pass"
      className="fixed inset-0 z-40 overflow-y-auto atmospheric-backdrop-pass text-on-background font-body screen-enter print-surface"
    >
      <AmbientDust opacityClass="opacity-55" />

      <div className="min-h-screen flex items-center justify-center p-gutter-md sm:p-gutter-lg relative z-10">
        <main className="w-full max-w-[820px] py-gutter-lg flex flex-col gap-gutter-lg">
          {/* Header + Top-Right Close Icon */}
          <header className="flex items-start justify-between gap-gutter-md pb-gutter-md border-b border-white/10">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-dot" aria-hidden="true" />
                <span className="font-label text-label-sm uppercase tracking-widest text-primary print-accent">
                  RYTHUVAANI • ZERO-PII PASS
                </span>
              </div>
              <h1 className="font-telugu text-headline-lg text-on-surface">
                రైతు సేవా కేంద్రం పాస్ • RSK Counter Pass
              </h1>
              <p className="font-body text-body-md text-on-surface-muted print-muted">
                {profile.summaryLine}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Full-Screen Pass"
              className="no-print inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-full bg-white/[0.06] text-on-surface-subtle hover:text-on-surface hover:bg-white/15 transition-colors duration-200 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </header>

          {/* TOP HALF: BOLD TELUGU (Ordered Stops + Green/Gold Document Checklist) */}
          <section
            aria-label="Telugu Counter Instructions"
            className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl pb-gutter-lg border-b border-white/10"
          >
            <div className="md:col-span-7 flex flex-col gap-gutter-md">
              <h2 className="font-telugu text-telugu-lg text-primary print-accent">
                వెళ్ళవలసిన క్రమం (తప్పనిసరి వరుస)
              </h2>
              <ol className="flex flex-col gap-gutter-md">
                {profile.visitSteps.map((step, idx) => {
                  const isLast = idx === profile.visitSteps.length - 1;
                  return (
                    <li key={step.step} className="flex items-start gap-gutter-md">
                      <div className="flex flex-col items-center">
                        <span
                          className={`w-7 h-7 rounded-full border font-label text-label-sm flex items-center justify-center shrink-0 tabular-nums ${
                            step.status === 'action'
                              ? 'bg-warning-container text-primary border-primary/40'
                              : 'bg-success-container text-on-success-container border-emerald-dot/40'
                          }`}
                        >
                          {step.step}
                        </span>
                        {!isLast && <span className="w-px h-8 bg-white/15 mt-1" aria-hidden="true" />}
                      </div>
                      <div>
                        <div className="font-telugu text-telugu-md text-on-surface">
                          {step.titleTe} • {step.title}
                        </div>
                        <p className="font-telugu text-telugu-sm text-on-surface-subtle print-muted mt-0.5">
                          {step.descriptionTe}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="md:col-span-5 md:border-l md:border-white/10 md:pl-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="font-telugu text-telugu-lg text-primary print-accent">
                తీసుకెళ్ళాల్సిన పత్రాలు
              </h2>
              <ul className="flex flex-col gap-3">
                {profile.documents.map((doc, idx) => (
                  <li
                    key={idx}
                    className={`flex items-center gap-2.5 font-telugu text-telugu-sm ${
                      doc.status === 'action' ? 'text-gold-core' : 'text-on-surface'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        doc.status === 'action' ? 'bg-primary' : 'bg-emerald-dot'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{doc.labelTe}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* BOTTOM HALF: CLEAN ENGLISH SUMMARY, BLOCKERS, HELPLINE, QR & DISCLAIMER */}
          <section
            aria-label="English Summary and Verification"
            className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-center"
          >
            <div className="md:col-span-8 flex flex-col gap-2">
              <div className="font-label text-label-sm uppercase tracking-widest text-on-surface-muted print-muted">
                ENGLISH SUMMARY &amp; BLOCKERS
              </div>
              <p className="font-body text-body-md text-on-surface-subtle">
                <strong className="text-gold-core print-accent">Blockers Identified:</strong>{' '}
                {profile.blockersSummary}
              </p>
              <div className="flex flex-wrap items-center gap-gutter-md pt-1 font-body text-body-md text-on-surface-muted print-muted">
                <span>
                  Portal: <strong className="text-on-surface">{profile.portal}</strong>
                </span>
                <span>
                  Helpline: <strong className="text-primary print-accent">{profile.helpline}</strong>
                </span>
              </div>
              <p className="font-label text-label-sm text-on-surface-muted print-muted pt-1">
                Preparation aid only — Zero PII (never asks for or stores Aadhaar, Bank Account, or OTP).
              </p>
            </div>

            <div className="md:col-span-4 flex flex-col items-center md:items-end justify-center gap-2">
              <div className="p-1.5 rounded-sm bg-card-ivory shadow-[0_0_24px_rgba(245,208,118,0.18)] border border-card-border/40">
                <QrCodeSvg
                  value={qrPayload}
                  size={88}
                  label={`Scannable RSK Pass QR ${profile.passCode}`}
                />
              </div>
              <span className="font-label text-label-sm tracking-widest text-on-surface-muted print-muted tabular-nums">
                {profile.passCode}
              </span>
            </div>
          </section>

          {/* Bottom Action Bar */}
          <footer className="no-print pt-gutter-md border-t border-white/10 flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onShareWhatsApp()}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary text-on-primary px-5 py-2 font-label text-label-sm hover:bg-gold-core transition-colors duration-200"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  share
                </span>
                <span>Share WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={onPrint}
                className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-subtle hover:text-primary px-2 py-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  print
                </span>
                <span>Print Pass</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="font-label text-label-sm text-on-surface-subtle hover:text-primary px-2 py-2 cursor-pointer"
            >
              Back to Voice
            </button>
          </footer>
        </main>
      </div>
    </div>
  );
}
