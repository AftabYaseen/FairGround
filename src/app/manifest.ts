import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FairGround",
    short_name: "FairGround",
    description: "A fair way to receive service requests. One request, one provider, no bidding wars.",
    start_url: "/",
    display: "standalone",
    background_color: "#F3F0E9",
    theme_color: "#1E2124",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
