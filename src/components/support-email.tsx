import { SUPPORT_EMAIL_PLACEHOLDER } from "@/lib/support-contact";

/** Renders the configured support address, or the marked placeholder when it is not set. */
export function SupportEmail({
  email,
  className = "link break-all",
}: {
  email: string | null;
  className?: string;
}) {
  if (!email) {
    return <span className="font-medium">{SUPPORT_EMAIL_PLACEHOLDER}</span>;
  }
  return (
    <a href={`mailto:${email}`} className={className}>
      {email}
    </a>
  );
}
