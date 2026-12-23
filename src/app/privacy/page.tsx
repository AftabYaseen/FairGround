import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/marketing/prose-page";
import { SupportEmail } from "@/components/support-email";
import { LEGAL_ENTITY } from "@/lib/legal";
import { pageMetadata } from "@/lib/seo";
import { getSupportEmails } from "@/lib/settings";

export const metadata: Metadata = pageMetadata({
  title: "Privacy policy",
  description: "What FairGround collects, why, who can see it and the choices you have.",
  path: "/privacy",
});

export default async function PrivacyPage() {
  const supportEmails = await getSupportEmails();
  return (
    <ProsePage
      title="Privacy policy"
      draft
      intro="Draft for legal review by OPAL Quality Systems Management. This is not a final legal document and may change before it is relied on."
    >
      <h2>Who we are</h2>
      <p>
        FairGround is operated by {LEGAL_ENTITY}. This policy explains what we collect when you use FairGround, why, and who can
        see it. We do not sell your information and we do not show advertising.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Account details</strong>: your name, email address, phone number and whether you are a client or a provider. Passwords are
          handled by our sign-in provider and stored only in hashed form.
        </li>
        <li>
          <strong>Provider profiles</strong>: business name, logo, description, categories, service ZIP codes, public phone number, website and
          location. These are public.
        </li>
        <li>
          <strong>Requests</strong>: the job details you send, your contact details on the request, the provider you chose, how you arrived (a
          provider&apos;s link or browsing), the status and the outcome.
        </li>
        <li>
          <strong>Fairness acknowledgement</strong>: when a client accepted the fairness statement, with the IP address and browser used.
        </li>
        <li>
          <strong>Billing (providers)</strong>: your card is entered in Authorize.net&apos;s secure form and stored by Authorize.net, never by
          FairGround. We keep the card brand, last 4 digits and expiry date, your invoices, and a record of the charges you authorised.
        </li>
        <li>
          <strong>Safety data</strong>: IP address, browser user agent and a device identifier created in your browser, plus counts of recent
          sign-ups and requests. We use these only to stop fake accounts, duplicate requests and abuse.
        </li>
        <li>
          <strong>Email records</strong>: which service emails we sent you and whether they were delivered.
        </li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To run your account, deliver requests and send the emails the service depends on.</li>
        <li>To verify clients&apos; phone numbers and enforce the <Link href="/fairness-policy" className="link">fairness policy</Link>.</li>
        <li>To bill providers for the plan and the extra requests they opted in to.</li>
        <li>To measure whether FairGround works, for example response times and how often requests lead to a hire. We report these as totals.</li>
      </ul>

      <h2>Who can see your details</h2>
      <ul>
        <li>
          A client&apos;s name, email and phone are shared only with the one provider the request was sent to, and with FairGround staff. They
          are never shown publicly.
        </li>
        <li>Provider profiles are public, and so is the phone number a provider chooses to show on their profile.</li>
        <li>FairGround staff can see account and request records to support users and handle abuse.</li>
        <li>We may share information if the law requires it, or to protect people from fraud or harm.</li>
      </ul>

      <h2>Services we use</h2>
      <p>These companies process data on our behalf, only to provide their part of the service:</p>
      <ul>
        <li>Supabase: database, file storage and sign-in.</li>
        <li>Vercel: website hosting.</li>
        <li>Resend: service emails.</li>
        <li>Twilio: text message codes for client phone verification.</li>
        <li>Authorize.net: card payments for provider plans.</li>
      </ul>

      <h2>Cookies</h2>
      <p>
        We use cookies only to keep you signed in and to remember which provider&apos;s link you arrived through, so a request sent from that
        link stays with that provider. We do not use advertising or tracking cookies.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep account, request and billing records while your account is open, and afterwards for as long as we need them for legal, tax
        and dispute purposes. Short-term safety counters are deleted automatically after 3 days. Exact retention periods will be set during
        legal review.
      </p>

      <h2>Security</h2>
      <p>
        Data is encrypted in transit. Access is controlled by database rules, so each person can only read what they are allowed to see. Card
        numbers never reach FairGround&apos;s systems.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>
          You can update your name from your account, clients can change their verified phone number, and providers can edit their public
          profile at any time. To remove a profile from the directory, contact us.
        </li>
        <li>
          To get a copy of your data, correct it, or delete your account, <Link href="/contact" className="link">contact us</Link>. Some records,
          such as invoices, may need to be kept for legal reasons.
        </li>
      </ul>

      <h2>Children</h2>
      <p>FairGround is not intended for anyone under 18, and we do not knowingly collect their information.</p>

      <h2>Changes to this policy</h2>
      <p>If we make a material change, we will tell you by email or in your account before it takes effect.</p>

      <h2>Contact</h2>
      <p>
        Questions about privacy? Email <SupportEmail emails={supportEmails} /> or see{" "}
        <Link href="/contact" className="link">contact</Link>.
      </p>
    </ProsePage>
  );
}
