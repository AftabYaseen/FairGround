/**
 * Public support addresses.
 *
 * Set NEXT_PUBLIC_SUPPORT_EMAIL (it is inlined at build time, so this file must
 * reference that name literally). The value may be one address or several,
 * separated by commas. Until a valid address is set, the site shows
 * SUPPORT_EMAIL_PLACEHOLDER instead of a made-up address.
 *
 * Server pages also accept app_settings.support_email when the env var has no
 * valid address. The env var wins when it does. Transactional email uses the env var.
 */
export const SUPPORT_EMAIL_PLACEHOLDER = "[set NEXT_PUBLIC_SUPPORT_EMAIL]";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validEmail(value: string | null | undefined): string | null {
  const raw = value?.trim() ?? "";
  if (!raw || raw.length > 254 || raw === SUPPORT_EMAIL_PLACEHOLDER || !EMAIL.test(raw)) return null;
  return raw;
}

/** Split a comma-separated list, trim each part, drop invalid entries, and keep the first of any duplicate (case-insensitive). */
export function parseSupportEmails(value: string | null | undefined): string[] {
  if (!value) return [];
  const seen = new Set<string>();
  const emails: string[] = [];
  for (const part of value.split(",")) {
    const email = validEmail(part);
    if (!email) continue;
    const key = email.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    emails.push(email);
  }
  return emails;
}

export function supportEmailsFromEnv(): string[] {
  return parseSupportEmails(process.env.NEXT_PUBLIC_SUPPORT_EMAIL);
}

export function resolveSupportEmails(fromSettings?: string | null): string[] {
  const fromEnv = supportEmailsFromEnv();
  if (fromEnv.length > 0) return fromEnv;
  return parseSupportEmails(fromSettings);
}
