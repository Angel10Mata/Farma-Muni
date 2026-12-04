import { MetadataRoute } from "next";

// App instalable (PWA)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FarmaMuni",
    short_name: "FarmaMuni",
    description:
      "Sistema de Gestión FarmaMuni para la optimización de operaciones y mejora de la eficiencia.",
    start_url: "/farmamuni",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#000000",
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
