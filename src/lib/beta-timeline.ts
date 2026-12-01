import { formatDateOnly } from "@/lib/format";
import type { AppSettings } from "@/lib/settings";

export const LIMITED_SPOTS = "Limited founding spots available";

/**
 * Beta and launch timing for marketing pages, read from app_settings.
 * A null date is never shown as a date: it falls back to "Limited founding spots available".
 */
export function betaTimeline(s: AppSettings) {
  const deadline = formatDateOnly(s.beta_signup_deadline);
  const launch = formatDateOnly(s.ga_launch_date);
  return {
    open: s.beta_open,
    /** Short status for badges and hero lines. */
    status: s.beta_open ? (deadline ? `Founding sign-up closes ${deadline}` : LIMITED_SPOTS) : "Founding spots are closed",
    /** Launch line, or the limited-spots fallback while the launch date is not set. */
    launch: launch ? `General launch ${launch}` : s.beta_open ? LIMITED_SPOTS : "Standard pricing applies",
    deadline,
    launchDate: launch,
  };
}
