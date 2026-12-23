import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/marketing/prose-page";
import { SupportEmail } from "@/components/support-email";
import { pageMetadata } from "@/lib/seo";
import { getSupportEmails } from "@/lib/settings";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description: "How to reach the FairGround team at OPAL Quality Systems Management.",
  path: "/contact",
});

export default async function ContactPage() {
  const supportEmails = await getSupportEmails();
  return (
    <ProsePage title="Contact" intro="We are here to help providers and clients get a fair deal.">
      <p>FairGround is a resource from OPAL Quality Systems Management.</p>
      <p>
        Email us at <SupportEmail emails={supportEmails} />.
      </p>
      <p>
        Looking for answers? Try the <Link href="/faq" className="link">FAQ</Link> or the{" "}
        <Link href="/fairness-policy" className="link">fairness policy</Link>.
      </p>
    </ProsePage>
  );
}
