import { SUPPORT_EMAIL_PLACEHOLDER } from "@/lib/support-contact";

/** Renders each configured support address as its own mailto link, or the marked placeholder. */
export function SupportEmail({
  emails,
  className = "link break-all",
}: {
  emails: string[];
  className?: string;
}) {
  if (emails.length === 0) {
    return <span className="font-medium">{SUPPORT_EMAIL_PLACEHOLDER}</span>;
  }
  return (
    <>
      {emails.map((email, index) => (
        <span key={email.toLowerCase()}>
          {index > 0 ? (index === emails.length - 1 ? " and " : ", ") : null}
          <a href={`mailto:${email}`} className={className}>
            {email}
          </a>
        </span>
      ))}
    </>
  );
}
