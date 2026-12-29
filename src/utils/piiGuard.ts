export interface RedactionResult {
  sanitized: string;
  redactedCount: number;
  redactedTypes: string[];
}

export function redactPII(input: string): RedactionResult {
  let sanitized = input;
  let redactedCount = 0;
  const types = new Set<string>();

  // 12-digit Aadhaar pattern (with or without spaces/hyphens)
  const aadhaarPattern = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
  sanitized = sanitized.replace(aadhaarPattern, () => {
    redactedCount += 1;
    types.add('Aadhaar-like number');
    return '[REDACTED_ID]';
  });

  // 10-digit Indian mobile phone numbers
  const phonePattern = /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g;
  sanitized = sanitized.replace(phonePattern, () => {
    redactedCount += 1;
    types.add('Phone number');
    return '[REDACTED_PHONE]';
  });

  // Bank account numbers (9 to 18 contiguous digits)
  const accountPattern = /\b\d{9,18}\b/g;
  sanitized = sanitized.replace(accountPattern, () => {
    redactedCount += 1;
    types.add('Account number');
    return '[REDACTED_ACCOUNT]';
  });

  // Explicit OTP mentions with 4-6 digit codes
  const otpPattern = /\b(otp|code|pin)\s*[:=-]?\s*\d{4,6}\b/gi;
  sanitized = sanitized.replace(otpPattern, (_, label: string) => {
    redactedCount += 1;
    types.add('OTP');
    return `${label}: [REDACTED_OTP]`;
  });

  return {
    sanitized,
    redactedCount,
    redactedTypes: Array.from(types),
  };
}
