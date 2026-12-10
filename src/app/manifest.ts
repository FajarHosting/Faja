import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest { return { name: "FAJAR STORE", short_name: "FAJA STORE", description: "Premium digital commerce", start_url: "/", display: "standalone", background_color: "#070b14", theme_color: "#070b14", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }] }; }
