import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/marketing/prose-page";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description: "How to reach the FairGround team at OPAL Quality Systems Management.",
  path: "/contact",
});

export default async function ContactPage() {
  // Support email is set by an admin in app_settings. The line is hidden while it is empty.
  const { support_email: supportEmail } = await getSettings();
  return (
    <ProsePage title="Contact" intro="We are here to help providers and clients get a fair deal.">
      <p>FairGround is a resource from OPAL Quality Systems Management.</p>
      {supportEmail ? (
        <p>
          Email us at{" "}
          <a href={`mailto:${supportEmail}`} className="link break-all">
            {supportEmail}
          </a>
          .
        </p>
      ) : null}
      <p>
        Looking for answers? Try the <Link href="/faq" className="link">FAQ</Link> or the{" "}
        <Link href="/fairness-policy" className="link">fairness policy</Link>.
      </p>
    </ProsePage>
  );
}
