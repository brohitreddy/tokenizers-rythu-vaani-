import type { FarmerProfile, SnapshotItem, VisitStep } from '../types';

const VILLAGE_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: 'Sabbavaram', regex: /\b(sabbavaram|sabbavaramlo)\b|సబ్బవరం/i },
  { name: 'Anakapalle', regex: /\b(anakapalle|anakapallelo|anakapalli)\b|అనకాపల్లి/i },
  { name: 'Bheemunipatnam', regex: /\b(bheemunipatnam|bheemili|bhimili)\b|భీమునిపట్నం|భీమిలి/i },
  { name: 'Guntur', regex: /\b(guntur|gunturlo)\b|గుంటూరు/i },
  { name: 'Kakinada', regex: /\b(kakinada|kakinadalo)\b|కాకినాడ/i },
  { name: 'Visakhapatnam', regex: /\b(visakhapatnam|vizag)\b|విశాఖపట్నం|వైజాగ్/i },
  { name: 'Nellore', regex: /\b(nellore|nellorelo)\b|నెల్లూరు/i },
  { name: 'Kurnool', regex: /\b(kurnool|kurnoollo)\b|కర్నూలు/i },
  { name: 'Tirupati', regex: /\b(tirupati|tirupathilo)\b|తిరుపతి/i },
  { name: 'Tenali', regex: /\b(tenali|tenalilo)\b|తెనాలి/i },
  { name: 'Ongole', regex: /\b(ongole|ongolelo)\b|ఒంగోలు/i },
  { name: 'Vijayawada', regex: /\b(vijayawada|bezawada)\b|విజయవాడ/i },
  { name: 'Rajahmundry', regex: /\b(rajahmundry|rajamahendravaram)\b|రాజమండ్రి|రాజమహేంద్రవరం/i },
  { name: 'Eluru', regex: /\b(eluru|elurulo)\b|ఏలూరు/i },
  { name: 'Narasaraopet', regex: /\b(narasaraopet)\b|నరసరావుపేట/i },
];

const CROP_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'Paddy', regex: /\b(paddy|rice|vari)\b|వరి|ధాన్యం/i },
  { label: 'Vegetables', regex: /\b(vegetables?|veg|kooragayalu|tomato|brinjal|okra)\b|కూరగాయలు|టమాటా|వంకాయ/i },
  { label: 'Cotton', regex: /\b(cotton|patti)\b|పత్తి/i },
  { label: 'Groundnut', regex: /\b(groundnuts?|peanut|verusanaga)\b|వేరుశనగ/i },
  { label: 'Sugarcane', regex: /\b(sugarcane|cheruku)\b|చెరకు/i },
  { label: 'Chilli', regex: /\b(chilli|chillies|mirchi)\b|మిర్చి/i },
  { label: 'Maize', regex: /\b(maize|corn|mokkajonna)\b|మొక్కజొన్న/i },
];

function extractAcres(text: string): number | null {
  const match = text.match(/(\d+(?:\.\d+)?)\s*(?:acres?|ac\.?|ekaralu|ekara|ekaram|ఎకరాలు|ఎకరాల|ఎకరం)/i);
  if (!match) return null;
  const val = parseFloat(match[1]);
  if (!Number.isFinite(val) || val <= 0 || val > 500) return null;
  return val;
}

function getSnapshotValue(snapshot: SnapshotItem[], label: string, fallback: string): string {
  return snapshot.find((item) => item.label.toLowerCase() === label.toLowerCase())?.value || fallback;
}

function getSnapshotStatus(
  snapshot: SnapshotItem[],
  label: string,
  fallback: SnapshotItem['status']
): SnapshotItem['status'] {
  return snapshot.find((item) => item.label.toLowerCase() === label.toLowerCase())?.status || fallback;
}

export interface EntityUpdateResult {
  profile: FarmerProfile;
  changed: boolean;
}

export function applyTranscriptEntities(
  prev: FarmerProfile,
  text: string,
  role: 'user' | 'bot'
): EntityUpdateResult {
  const trimmed = text.trim();
  if (!trimmed) return { profile: prev, changed: false };

  let changed = false;
  let village = prev.village;
  let landTypeKey = prev.landTypeKey;
  let landLabel = prev.landLabel;
  let crop = prev.crop;
  let cropKey = prev.cropKey;

  let landProofVal = getSnapshotValue(prev.snapshot, 'Land Proof', '1B Verified');
  let landProofStatus = getSnapshotStatus(prev.snapshot, 'Land Proof', 'ok');
  let bankLinkVal = getSnapshotValue(prev.snapshot, 'Bank Link', 'NPCI Check');
  let bankLinkStatus = getSnapshotStatus(prev.snapshot, 'Bank Link', 'action');
  let ekycVal = getSnapshotValue(prev.snapshot, 'e-KYC', 'At RSK');
  let ekycStatus = getSnapshotStatus(prev.snapshot, 'e-KYC', 'pending');

  const riskSet = new Set(prev.riskFlags);
  const schemeSet = new Set(prev.matchedSchemes);

  // 1. Village detection
  for (const vp of VILLAGE_PATTERNS) {
    if (vp.regex.test(trimmed)) {
      if (village !== vp.name) {
        village = vp.name;
        changed = true;
      }
      break;
    }
  }

  // 2. Acres detection
  const acres = extractAcres(trimmed);
  const existingAcresMatch = prev.crop.match(/(\d+(?:\.\d+)?)\s*Ac/i);
  const effectiveAcres = acres ?? (existingAcresMatch ? parseFloat(existingAcresMatch[1]) : 2);

  // 3. Crop detection
  const existingCropWord = prev.crop.replace(/^\d+(?:\.\d+)?\s*Ac\s*/i, '').trim() || 'Paddy';
  let nextCropWord = existingCropWord;
  for (const cp of CROP_PATTERNS) {
    if (cp.regex.test(trimmed)) {
      nextCropWord = cp.label;
      break;
    }
  }
  const formattedAcres = Number.isInteger(effectiveAcres) ? String(effectiveAcres) : effectiveAcres.toFixed(1);
  const candidateCrop = `${formattedAcres} Ac ${nextCropWord}`;
  if (candidateCrop !== prev.crop) {
    crop = candidateCrop;
    cropKey = `${formattedAcres}_ac_${nextCropWord.toLowerCase()}`;
    changed = true;
  }

  // 4. Own vs Tenant / Koulu detection
  const mentionsTenant = /\b(tenant|koulu|lease|rented|renter)\b|కౌలు|లీజు/i.test(trimmed);
  const mentionsOwner = /\b(own land|owner|pattadar|sontha|my own)\b|సొంత భూమి|పట్టాదారు|నా సొంత/i.test(trimmed);

  if (mentionsTenant) {
    if (landTypeKey !== 'tenant_koulu') changed = true;
    landTypeKey = 'tenant_koulu';
    landLabel = 'Tenant / Koulu';
  } else if (mentionsOwner || (effectiveAcres > 5 && !mentionsTenant && role === 'user')) {
    const nextKey = effectiveAcres > 5 ? 'owner_large' : 'owner_pattadar';
    const nextLbl = effectiveAcres > 5 ? `Owner (${formattedAcres} Acres)` : 'Owner / Pattadar';
    if (landTypeKey !== nextKey || landLabel !== nextLbl) changed = true;
    landTypeKey = nextKey;
    landLabel = nextLbl;
    riskSet.delete('verbal_lease');
    if (landProofVal === 'Verbal Lease') {
      landProofVal = '1B Verified';
      landProofStatus = 'ok';
    }
  }

  // 5. Verbal lease / CCRC detection
  const mentionsVerbalLease = /\b(verbal lease|oral lease|no ccrc|no card|without ccrc)\b|నోటి కౌలు|కార్డు లేదు/i.test(trimmed);
  const mentionsHasCcrc = /\b(have ccrc|got ccrc|ccrc ready|ccrc issued|ccrc ఉంది|ccrc కార్డు ఉంది)\b/i.test(trimmed);
  const mentionsCcrcQuestion = /\b(ccrc)\b|ccrc/i.test(trimmed);

  if (mentionsVerbalLease) {
    landProofVal = 'Verbal Lease';
    landProofStatus = 'action';
    riskSet.add('verbal_lease');
    riskSet.delete('ccrc_pending');
    changed = true;
  } else if (mentionsHasCcrc && !mentionsVerbalLease) {
    landProofVal = 'CCRC Active';
    landProofStatus = 'ok';
    riskSet.delete('verbal_lease');
    riskSet.delete('ccrc_pending');
    changed = true;
  } else if (mentionsCcrcQuestion && landTypeKey === 'tenant_koulu' && landProofStatus !== 'ok') {
    landProofVal = landProofVal === 'Verbal Lease' ? 'Verbal Lease' : 'CCRC Needed';
    landProofStatus = 'action';
    riskSet.add('verbal_lease');
    changed = true;
  }

  // 6. New bank account / NPCI / DBT detection
  const mentionsNewBankOrNpciIssue =
    /\b(new bank|new account|opened a new|not seeded|npci check|npci link|no dbt)\b|కొత్త బ్యాంకు|కొత్త ఖాతా|లింక్ లేదు/i.test(trimmed);
  const mentionsDbtActive =
    /\b(npci active|dbt active|already seeded|seeded ok|db[t]?\s*linked)\b|లింక్ అయింది|డబ్బులు పడ్డాయి/i.test(trimmed);

  if (mentionsNewBankOrNpciIssue) {
    bankLinkVal = 'NPCI Check';
    bankLinkStatus = 'action';
    riskSet.add('npci_unverified');
    changed = true;
  } else if (mentionsDbtActive) {
    bankLinkVal = 'DBT Active';
    bankLinkStatus = 'ok';
    riskSet.delete('npci_unverified');
    changed = true;
  }

  // 7. Loan / APMIP signals
  if (/\b(loan|vaddi|runalu|runam)\b|రుణం|వడ్డీ/i.test(trimmed)) {
    schemeSet.add('Vaddi Leni Runalu');
    if (/\b(due|pending|old loan|active loan)\b|పాత రుణ/i.test(trimmed)) {
      riskSet.add('loan_receipt_due');
      changed = true;
    }
  }
  if (/\b(drip|sprinkler|apmip|micro.?irrigation)\b|డ్రిప్|స్ప్రింక్లర్/i.test(trimmed)) {
    schemeSet.add('APMIP');
    if (effectiveAcres > 5) {
      riskSet.add('large_holding_slab_check');
    }
    changed = true;
  }
  if (/\b(e-?kyc|biometric)\b/i.test(trimmed)) {
    ekycVal = 'At RSK';
    ekycStatus = 'pending';
  }
  if (/\b(e-?crop)\b/i.test(trimmed)) {
    ekycVal = 'e-Crop Check';
    ekycStatus = 'action';
    riskSet.add('ecrop_pending');
    changed = true;
  }

  if (!changed) {
    return { profile: prev, changed: false };
  }

  const nextSnapshot: SnapshotItem[] = [
    { label: 'Village', value: village, status: 'ok' },
    { label: 'Land', value: landLabel, status: 'ok' },
    { label: 'Crop', value: crop, status: 'ok' },
    { label: 'Land Proof', value: landProofVal, status: landProofStatus },
    { label: 'Bank Link', value: bankLinkVal, status: bankLinkStatus },
    { label: 'e-KYC', value: ekycVal, status: ekycStatus },
  ];

  // Build ordered 3-step Visit Sequencer dynamically from detected blockers
  const steps: VisitStep[] = [];
  if (bankLinkStatus === 'action' || riskSet.has('npci_unverified')) {
    steps.push({
      step: String(steps.length + 1).padStart(2, '0'),
      title: 'Bank Branch',
      titleTe: 'బ్యాంకు శాఖ',
      description: 'Submit Aadhaar-NPCI/DBT seeding form first',
      descriptionTe: 'బ్యాంకులో NPCI లింక్ చేయించుకోండి',
      status: 'action',
    });
  } else if (riskSet.has('loan_receipt_due')) {
    steps.push({
      step: String(steps.length + 1).padStart(2, '0'),
      title: 'Bank Branch',
      titleTe: 'బ్యాంకు శాఖ',
      description: 'Collect timely repayment receipt for Vaddi Leni Runalu',
      descriptionTe: 'వడ్డీ లేని రుణాల కోసం రుణ చెల్లింపు రసీదు పొందండి',
      status: 'action',
    });
  }

  if (landTypeKey === 'tenant_koulu' && (landProofStatus === 'action' || riskSet.has('verbal_lease'))) {
    steps.push({
      step: String(steps.length + 1).padStart(2, '0'),
      title: 'Village Secretariat',
      titleTe: 'గ్రామ సచివాలయం',
      description: 'Get CCRC card with landowner',
      descriptionTe: 'భూ యజమానితో CCRC కార్డు పొందండి',
      status: 'action',
    });
  } else if (riskSet.has('large_holding_slab_check')) {
    steps.push({
      step: String(steps.length + 1).padStart(2, '0'),
      title: 'Mandal Horticulture Office',
      titleTe: 'మండల ఉద్యానవన కార్యాలయం',
      description: `Confirm APMIP subsidy slab for ${formattedAcres} acres`,
      descriptionTe: `${formattedAcres} ఎకరాలకు APMIP రాయితీ శాతం నిర్ధారించండి`,
      status: 'action',
    });
  }

  if (steps.length < 2 && schemeSet.has('APMIP') && landTypeKey !== 'tenant_koulu') {
    steps.push({
      step: String(steps.length + 1).padStart(2, '0'),
      title: 'Horticulture / APMIP Desk',
      titleTe: 'APMIP ఉద్యానవన డెస్క్',
      description: 'Submit water source note for micro-irrigation subsidy',
      descriptionTe: 'డ్రిప్/స్ప్రింక్లర్ కోసం నీటి వనరు వివరాలు ఇవ్వండి',
      status: 'ready',
    });
  }

  // Always end with RSK visit
  steps.push({
    step: String(steps.length + 1).padStart(2, '0'),
    title: 'Rythu Seva Kendra (RSK)',
    titleTe: 'రైతు సేవా కేంద్రం (RSK)',
    description:
      ekycStatus === 'action'
        ? `Verify ${nextCropWord.toLowerCase()} e-Crop entry & complete biometric e-KYC`
        : 'Complete biometric e-KYC & verify',
    descriptionTe: 'RSK లో e-KYC పూర్తి చేయండి',
    status: ekycStatus === 'action' ? 'action' : 'ready',
  });

  // Pad to 3 clean steps if fewer than 3
  while (steps.length < 3) {
    const num = String(steps.length + 1).padStart(2, '0');
    steps.splice(steps.length - 1, 0, {
      step: num,
      title: 'Village Secretariat',
      titleTe: 'గ్రామ సచివాలయం',
      description: 'Verify farmer profile & supporting records',
      descriptionTe: 'రైతు వివరాలు మరియు పత్రాలు సరిచూసుకోండి',
      status: 'ready',
    });
  }

  const normalizedSteps = steps.slice(0, 3).map((s, idx) => ({
    ...s,
    step: String(idx + 1).padStart(2, '0'),
  }));

  // Derive blockers summary dynamically
  const blockerParts: string[] = [];
  if (landTypeKey === 'tenant_koulu' && landProofStatus === 'action') {
    blockerParts.push('Verbal lease requires a formal CCRC tenant card');
  }
  if (bankLinkStatus === 'action') {
    blockerParts.push('newly opened bank account needs Aadhaar-NPCI/DBT seeding');
  }
  if (riskSet.has('loan_receipt_due')) {
    blockerParts.push('active crop loan requires timely repayment receipt');
  }
  if (riskSet.has('large_holding_slab_check')) {
    blockerParts.push('holding above 5 acres needs APMIP subsidy slab check');
  }
  if (ekycStatus === 'action') {
    blockerParts.push(`${nextCropWord.toLowerCase()} e-Crop registration needs confirmation`);
  }

  const blockersSummary =
    blockerParts.length > 0
      ? `${blockerParts.map((b, i) => (i === 0 ? b : b)).join(', and ')} before scheme disbursement.`
      : 'Core ownership, crop, and DBT requirements appear ready. Complete biometric e-KYC verification at the RSK counter.';

  const actionsNeededCount = nextSnapshot.filter((item) => item.status === 'action').length;
  const villagePrefix = village.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'RSK';

  return {
    changed: true,
    profile: {
      ...prev,
      village,
      landTypeKey,
      landLabel,
      crop,
      cropKey,
      passCode: prev.passCode.startsWith(`RV-${villagePrefix}`)
        ? prev.passCode
        : `RV-${villagePrefix}-${prev.passCode.slice(-3)}`,
      actionsNeededCount,
      summaryLine: `${village} • ${prev.name} (${landLabel}) • ${crop}`,
      snapshot: nextSnapshot,
      visitSteps: normalizedSteps,
      matchedSchemes: Array.from(schemeSet),
      riskFlags: Array.from(riskSet),
      blockersSummary,
    },
  };
}
