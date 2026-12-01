import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "@/components/marketing/prose-page";
import { money } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = pageMetadata({
  title: "Fairness policy",
  description:
    "How FairGround keeps requests exclusive: one active request per client, provider link protection, duplicate job checks and what happens when the rules are broken.",
  path: "/fairness-policy",
});

export default async function FairnessPolicyPage() {
  const s = await getSettings();
  return (
    <ProsePage
      title="Fairness policy"
      draft
      intro="FairGround does not allow multi-provider bidding for the same job. This is built into the system, not just asked of you."
    >
      <h2>The fairness statement</h2>
      <p>Every client accepts this statement before their first request:</p>
      <blockquote className="border-l-4 border-safety bg-white p-5 text-lg">{s.fairness_statement}</blockquote>

      <h2>One active request, one provider</h2>
      <p>
        A client can have one active request on the whole platform at a time, sent to one provider. A request stays active until the provider
        declines, completes or closes it, the client closes it, FairGround closes it, or it expires after {s.request_expiry_days} days. Once it
        is no longer active, the client can send a new request.
      </p>

      <h2>Provider links are exclusive</h2>
      <p>
        Every provider has their own FairGround link. If you arrive through it, your request goes to that provider and you will not be shown
        other providers while that request is open. This protects the time and money providers spend on their own marketing.
      </p>

      <h2>Browsing the network</h2>
      <p>
        If you arrive without a provider&apos;s link, you can browse providers by service and ZIP code, then choose one. You may submit one
        active request to one provider at a time, so please review profiles carefully before you choose.
      </p>

      <h2>No shopping the same job around</h2>
      <p>
        If you close a request and send a very similar job for the same service and ZIP code within 72 hours, it is blocked and recorded as a
        violation. This does not apply if the provider declined or closed your request, or it expired: you are then free to take the job
        to another provider.
      </p>

      <h2>Verified requests only</h2>
      <p>
        Every request comes from a client with a confirmed email address and a verified phone number, and includes their name and the details
        of the job. We limit sign-ups and requests by network, phone number and device to stop fake accounts.
      </p>

      <h2>What happens if the rules are broken</h2>
      <ul>
        <li>First violation: a warning on your account.</li>
        <li>Second violation: you cannot send requests for 7 days.</li>
        <li>Third violation: your account is suspended.</li>
      </ul>
      <p>
        Accounts that share a device with a suspended account are flagged for review. A person on our team reviews flagged accounts and can
        restore access when it is fair to do so. If you think we made a mistake, <Link href="/contact" className="link">contact us</Link>.
      </p>

      <h2>Our promise to providers</h2>
      <ul>
        <li>Every request you receive is exclusive. No bidding wars, shared requests or multi-provider shopping.</li>
        <li>
          {s.included_requests} requests a month are included. At your limit, new requests pause automatically unless you choose to accept
          extra requests ({money(s.beta_overage_cents)} each on the founding plan, {money(s.std_overage_cents)} on the standard plan).
        </li>
        <li>You can pause and resume requests at any time with one click, with no penalty. Your profile stays listed while paused.</li>
        <li>FairGround never charges for a request without your consent.</li>
        <li>Requests are not refundable, but spam or fake requests that our team marks invalid do not count toward your limit or your bill.</li>
      </ul>

      <h2>What we ask of providers</h2>
      <ul>
        <li>Respond to requests promptly, and decline the ones you cannot take so the client is not left waiting.</li>
        <li>
          If a job needs skills you do not have, partner with another provider to get it done. Collaboration, not competition, is how FairGround
          works.
        </li>
        <li>Close every request with an honest outcome: hired, not hired, or no response.</li>
        <li>Use a client&apos;s details only for their request.</li>
      </ul>
    </ProsePage>
  );
}
