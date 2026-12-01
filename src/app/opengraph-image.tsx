import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "FairGround: a fair way to receive service requests. One request, one provider, no bidding wars.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (file: string) => readFile(join(process.cwd(), "node_modules/@fontsource", file));

export default async function OpengraphImage() {
  const [heading, body] = await Promise.all([
    font("bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff"),
    font("figtree/files/figtree-latin-500-normal.woff"),
  ]);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#1E2124", fontFamily: "Figtree" }}>
        <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "space-between", padding: "64px 72px 56px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <svg width="64" height="64" viewBox="0 0 32 32">
              <rect width="32" height="32" rx="6" fill="#F2B705" />
              <rect x="6" y="19" width="20" height="4" rx="1" fill="#1E2124" />
              <rect x="9" y="9" width="4" height="10" fill="#1E2124" />
              <rect x="19" y="9" width="4" height="10" fill="#1E2124" />
            </svg>
            <span style={{ fontFamily: "Bricolage", fontSize: 44, color: "#FFFFFF", letterSpacing: "-0.02em" }}>FairGround</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 24, color: "#F2B705", letterSpacing: "0.18em", textTransform: "uppercase" }}>Not a lead auction</span>
            <span style={{ marginTop: 18, fontFamily: "Bricolage", fontSize: 76, lineHeight: 1.04, color: "#FFFFFF", letterSpacing: "-0.02em", maxWidth: 960 }}>
              A fair way to receive service requests.
            </span>
            <span style={{ marginTop: 24, fontSize: 30, color: "#F3F0E9" }}>One request. One provider. No bidding wars, no surprise fees.</span>
          </div>
        </div>
        <div
          style={{
            height: 28,
            display: "flex",
            backgroundImage: "repeating-linear-gradient(-45deg, #F2B705 0 22px, #1E2124 22px 44px)",
          }}
        />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Bricolage", data: heading, weight: 700, style: "normal" },
        { name: "Figtree", data: body, weight: 500, style: "normal" },
      ],
    },
  );
}
