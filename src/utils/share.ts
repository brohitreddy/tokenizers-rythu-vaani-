import type { FarmerProfile } from '../types';

export function buildQrPayload(profile: FarmerProfile): string {
  const stops = profile.visitSteps
    .map((s) => `${s.step}:${s.title}`)
    .join(' > ');
  return [
    `RYTHUVAANI ZERO-PII PASS ${profile.passCode}`,
    `${profile.village} | ${profile.landLabel} | ${profile.crop}`,
    `Stops: ${stops}`,
    `Schemes: ${profile.matchedSchemes.join(', ')}`,
    `Portal: ${profile.portal} | Helpline: ${profile.helpline}`,
    `Zero PII Stored`,
  ].join('\n');
}

export function formatPassForWhatsApp(profile: FarmerProfile): string {
  const steps = profile.visitSteps
    .map((s) => `${s.step}. ${s.titleTe} • ${s.title} — ${s.description}`)
    .join('\n');
  const docs = profile.documents
    .map((d) => `• ${d.labelTe} (${d.labelEn})`)
    .join('\n');

  return [
    `RythuVaani (రైతువాణి) — Zero-PII RSK Counter Pass`,
    `Pass Code: ${profile.passCode}`,
    `${profile.summaryLine}`,
    ``,
    `Ordered Visit Sequence / వెళ్ళవలసిన క్రమం:`,
    steps,
    ``,
    `Documents to Carry / తీసుకెళ్ళాల్సిన పత్రాలు:`,
    docs,
    ``,
    `Matched Schemes: ${profile.matchedSchemes.join(', ')}`,
    `Portal: ${profile.portal} | Helpline: ${profile.helpline}`,
    `Preparation aid only • Zero PII stored.`,
  ].join('\n');
}

export function getWhatsAppShareUrl(profile: FarmerProfile): string {
  return `https://wa.me/?text=${encodeURIComponent(formatPassForWhatsApp(profile))}`;
}

export async function copyPassSummary(profile: FarmerProfile): Promise<boolean> {
  const text = formatPassForWhatsApp(profile);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
