import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";
import { getSession } from "@/lib/auth";
import { postLoginPath } from "@/lib/post-login";

export const metadata: Metadata = pageMetadata({ title: "Create your account", description: "Join FairGround as a service provider or a client. Exclusive requests, no bidding wars.", path: "/signup" });

export default async function SignupPage(props: PageProps<"/signup">) {
  const session = await getSession();
  if (session?.profile) redirect(postLoginPath(session.profile));

  const { role } = await props.searchParams;
  const defaultRole = role === "provider" || role === "client" ? role : undefined;

  return (
    <AuthShell
      title="Join FairGround"
      description="One request. One provider. No bidding wars."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="link">
            Log in
          </Link>
        </>
      }
    >
      <SignupForm defaultRole={defaultRole} />
      <p className="mt-4 text-center text-sm">
        <Link href="/contact" className="link">
          Having Trouble Creating An Account?
        </Link>
      </p>
    </AuthShell>
  );
}
