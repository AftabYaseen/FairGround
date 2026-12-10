/**
 * Public support address.
 *
 * Set NEXT_PUBLIC_SUPPORT_EMAIL (it is inlined at build time, so this file must
 * reference that name literally). Until it is set, the site shows SUPPORT_EMAIL_PLACEHOLDER
 * instead of a made-up address.
 *
 * Server pages also accept app_settings.support_email when the env var is empty.
 * The env var wins when both are set. Transactional email uses the env var.
 */
export const SUPPORT_EMAIL_PLACEHOLDER = "[set NEXT_PUBLIC_SUPPORT_EMAIL]";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validEmail(value: string | null | undefined): string | null {
  const raw = value?.trim() ?? "";
  if (!raw || raw.length > 254 || raw === SUPPORT_EMAIL_PLACEHOLDER || !EMAIL.test(raw)) return null;
  return raw;
}

export function supportEmailFromEnv(): string | null {
  return validEmail(process.env.NEXT_PUBLIC_SUPPORT_EMAIL);
}

export function resolveSupportEmail(fromSettings?: string | null): string | null {
  return supportEmailFromEnv() ?? validEmail(fromSettings);
}
