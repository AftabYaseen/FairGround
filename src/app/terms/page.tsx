import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/marketing/prose-page";
import { SupportEmail } from "@/components/support-email";
import { money } from "@/lib/format";
import { LEGAL_ENTITY } from "@/lib/legal";
import { pageMetadata } from "@/lib/seo";
import { getSettings, getSupportEmails } from "@/lib/settings";

export const metadata: Metadata = pageMetadata({
  title: "Terms of service",
  description: "The terms for using FairGround as a client or service provider, including plans, billing and fair use.",
  path: "/terms",
});

export default async function TermsPage() {
  const [s, supportEmails] = await Promise.all([getSettings(), getSupportEmails()]);
  return (
    <ProsePage
      title="Terms of service"
      draft
      intro="Draft for legal review by OPAL Quality Systems Management. This is not a final legal document and may change before it is relied on."
    >
      <h2>1. About these terms</h2>
      <p>
        FairGround is a service request platform operated by {LEGAL_ENTITY} (&quot;FairGround&quot;, &quot;we&quot;,
        &quot;us&quot;).
        These terms apply to everyone who uses FairGround: clients who send requests, service providers who receive them, and visitors.
        By creating an account or sending a request, you agree to these terms, the{" "}
        <Link href="/fairness-policy" className="link">fairness policy</Link> and the <Link href="/privacy" className="link">privacy policy</Link>.
      </p>

      <h2>2. Who can use FairGround</h2>
      <ul>
        <li>You must be at least 18 years old and able to enter a binding agreement.</li>
        <li>Providers must run a real, lawful business and be allowed to offer the services they list.</li>
        <li>FairGround currently serves the United States. Client phone verification works with US numbers only.</li>
      </ul>

      <h2>3. Accounts and verification</h2>
      <ul>
        <li>Give accurate details and keep them up to date. Every account confirms its email address.</li>
        <li>Clients also verify a US mobile number by text message before sending a request. Each phone number can belong to one client account.</li>
        <li>Providers give a business phone number. Several provider accounts may share one office line.</li>
        <li>You are responsible for keeping your password safe and for activity on your account. Tell us straight away if you think it has been misused.</li>
        <li>Accounts and request records are stored with Supabase. Client phone numbers are verified by text message. Provider card payments are handled by Authorize.net, as described below.</li>
        <li>You may not create extra accounts to get around a limit, a lock or a suspension.</li>
      </ul>

      <h2>4. How requests work</h2>
      <ul>
        <li>Before their first request, clients accept the fairness statement. We keep a record of that acceptance.</li>
        <li>A client may have one active request on the whole platform at a time, sent to one provider.</li>
        <li>
          A request stays active until the provider declines, completes or closes it, the client closes it, we close it, or it expires after{" "}
          {s.request_expiry_days} days.
        </li>
        <li>A client who arrives through a provider&apos;s own FairGround link can only send that request to that provider.</li>
        <li>Requests must describe a real job. Spam, tests, fake details and requests sent to collect prices from several providers are not allowed.</li>
      </ul>

      <h2>5. Provider responsibilities</h2>
      <ul>
        <li>Keep your profile accurate, including the services you offer, the areas you serve and how clients can reach you.</li>
        <li>You are responsible for your own licences, permits, insurance, taxes and the quality of your work.</li>
        <li>Respond to requests promptly. Decline a request you cannot take, so the client can go elsewhere.</li>
        <li>Close each request with an honest outcome. Outcomes help us measure whether FairGround works for providers.</li>
        <li>You may bring in another provider to help with a job. You may not sell, share or pass on a client&apos;s details for any other purpose.</li>
        <li>Use client contact details only to respond to that client&apos;s request.</li>
      </ul>

      <h2>6. Plans and billing for providers</h2>
      <ul>
        <li>
          Plans are month to month. Founding member pricing is {money(s.beta_monthly_cents)} a month with a {money(s.beta_setup_cents)} setup fee.
          Standard pricing is {money(s.std_monthly_cents)} a month with a {money(s.std_setup_cents)} one-time setup fee. Current prices are always
          shown on the <Link href="/beta" className="link">pricing page</Link> and on your billing page before you agree to them.
        </li>
        <li>Each plan includes {s.included_requests} requests a calendar month.</li>
        <li>
          When you reach your monthly limit, new requests pause automatically until the next month. Extra requests are only accepted if you
          turn them on. Each extra request is billed at the price shown when it arrived ({money(s.beta_overage_cents)} on the founding plan,{" "}
          {money(s.std_overage_cents)} on the standard plan), at the end of that month.
        </li>
        <li>
          Founding members keep their founding price for {s.founding_lock_months} months. We give at least 60 days notice by email before the price
          changes.
        </li>
        <li>
          Payments are processed by Authorize.net. Card numbers are entered in Authorize.net&apos;s secure form and are never sent to or stored
          on FairGround&apos;s servers. You authorise us to charge the card on file for your monthly plan, the setup fee and any extra requests
          you opted in to. FairGround never charges for a request without your consent.
        </li>
        <li>If a payment fails, new requests are paused until your billing is up to date. Your profile stays listed.</li>
        <li>You can cancel at any time from your billing page. You keep receiving requests until the end of the period you have paid for.</li>
      </ul>

      <h2>7. No refunds for requests</h2>
      <p>
        Every request is exclusive and delivered in good faith, so requests and monthly fees are not refundable. If a request is spam or fake,
        tell us. If our team marks it invalid, it does not count toward your monthly limit or your bill.
      </p>

      <h2>8. Fair use and enforcement</h2>
      <p>
        We check for repeated or duplicate requests, shared devices and other attempts to get around the rules. Breaking the fairness policy
        leads to a warning, then a 7-day lock on sending requests, then suspension. We may skip steps for serious abuse, such as fraud or
        harassment. If you think we got it wrong, <Link href="/contact" className="link">contact us</Link> and a person will review it.
      </p>

      <h2>9. Our role</h2>
      <p>
        FairGround introduces clients to providers. We are not a party to any agreement between a client and a provider, we do not employ
        providers, and we do not guarantee the quality, safety, legality or price of any work. Clients should check a provider&apos;s
        licences, insurance and references before hiring them.
      </p>

      <h2>10. Profiles and content</h2>
      <p>
        Providers keep ownership of their business name, logo and profile text. By publishing a profile, you allow us to display it on
        FairGround and in search results and shared links. Do not upload anything you do not have the right to use, or anything misleading,
        offensive or unlawful.
      </p>

      <h2>11. Things you must not do</h2>
      <ul>
        <li>Use FairGround for anything unlawful, or to send spam, harassment or misleading requests.</li>
        <li>Scrape, copy or resell provider or client information.</li>
        <li>Try to get around limits, verification or security, or interfere with how the service runs.</li>
        <li>Pretend to be someone else, or misrepresent your business.</li>
      </ul>

      <h2>12. Suspension and closing accounts</h2>
      <p>
        You can stop using FairGround at any time. We may limit, pause or close an account that breaks these terms or the fairness policy, or
        that puts other users at risk. Where we reasonably can, we will tell you why.
      </p>

      <h2>13. Disclaimers and liability</h2>
      <p>
        FairGround is provided &quot;as is&quot;. We work to keep it available and accurate but cannot promise it will always be uninterrupted or
        error free. To the extent the law allows, we are not liable for indirect or consequential losses, or for anything arising from work
        agreed between a client and a provider. Our total liability to a provider is limited to the fees that provider paid us in the 3 months
        before the claim.
      </p>

      <h2>14. Changes to these terms</h2>
      <p>
        We may update these terms. If a change materially affects you, we will tell you by email or in your account before it takes effect.
        Price changes always come with at least 60 days notice.
      </p>

      <h2>15. Governing law</h2>
      <p>These terms are governed by the laws of the State of New York, without regard to its conflict-of-law principles.</p>

      <h2>16. Contact</h2>
      <p>
        Questions about these terms? Email <SupportEmail emails={supportEmails} /> or see{" "}
        <Link href="/contact" className="link">contact</Link>.
      </p>
    </ProsePage>
  );
}
