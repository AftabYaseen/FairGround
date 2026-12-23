"use client";

import { useEffect } from "react";
import { SUPPORT_EMAIL_PLACEHOLDER, supportEmailsFromEnv } from "@/lib/support-contact";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const emails = supportEmailsFromEnv();

  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#F3F0E9", color: "#1E2124", fontFamily: "Figtree, Segoe UI, sans-serif" }}>
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "96px 24px", textAlign: "center" }}>
          <h1 style={{ fontSize: 32, letterSpacing: "-0.02em" }}>Something went wrong</h1>
          <p style={{ color: "#5E646B", lineHeight: 1.6 }}>
            Please try again. If it keeps happening, contact us
            {emails.length > 0 ? (
              <>
                {" "}
                at{" "}
                {emails.map((email, index) => (
                  <span key={email.toLowerCase()}>
                    {index > 0 ? (index === emails.length - 1 ? " and " : ", ") : null}
                    <a href={`mailto:${email}`}>{email}</a>
                  </span>
                ))}
              </>
            ) : (
              <> ({SUPPORT_EMAIL_PLACEHOLDER})</>
            )}
            .
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: 24,
              background: "#F2B705",
              color: "#1E2124",
              fontWeight: 600,
              border: 0,
              borderRadius: 6,
              padding: "12px 22px",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
