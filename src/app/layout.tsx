import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { CANONICAL_ORIGIN } from "@/lib/canonical";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const DESCRIPTION =
  "FairGround is not a lead auction. One client, one request, one provider. No bidding wars, no shared leads, no surprise fees.";

export const metadata: Metadata = {
  // Canonical, Open Graph and image URLs always point at the production host, whatever host served the page.
  metadataBase: new URL(CANONICAL_ORIGIN),
  title: {
    default: "FairGround: a fair way to receive service requests",
    template: "%s | FairGround",
  },
  description: DESCRIPTION,
  applicationName: "FairGround",
  creator: "OPAL Quality Systems Management",
  publisher: "OPAL Quality Systems Management",
  keywords: ["contractor leads", "service requests", "exclusive leads", "no bidding", "home services", "trades", "lead platform alternative"],
  openGraph: {
    type: "website",
    siteName: "FairGround",
    locale: "en_US",
    title: "FairGround: a fair way to receive service requests",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "FairGround: a fair way to receive service requests",
    description: DESCRIPTION,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#1E2124",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} ${figtree.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[6px] focus:bg-safety focus:px-4 focus:py-2 focus:font-semibold focus:text-charcoal"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
