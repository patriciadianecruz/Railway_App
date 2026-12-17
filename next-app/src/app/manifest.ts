import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Avasia",
    short_name: "Avasia",
    description: "A quiet task list, saved securely in Neon Postgres.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/avasia-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
