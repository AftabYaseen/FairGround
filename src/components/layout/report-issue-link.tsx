"use client";

import { usePathname } from "next/navigation";

const CLASSES = {
  header:
    "rounded-[6px] px-3 py-2 text-sm font-medium text-plaster hover:bg-charcoal-2 hover:text-white",
  menu: "block rounded-[6px] px-3 py-2.5 text-plaster hover:bg-charcoal-2",
} as const;

/** Plain anchor on purpose: Next Link would prefetch the route and mint a token. */
export function ReportIssueLink({ variant }: { variant: keyof typeof CLASSES }) {
  const pathname = usePathname();
  const screen = pathname && pathname.startsWith("/") ? pathname : "";
  const href = screen ? `/api/report-link?screen=${encodeURIComponent(screen)}` : "/api/report-link";

  return (
    <a href={href} className={CLASSES[variant]}>
      Report an issue
    </a>
  );
}
