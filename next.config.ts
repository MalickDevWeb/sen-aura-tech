import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { securityHeaders } from "./src/config/securityHeaders";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: process.cwd(),
  reactStrictMode: true,
  experimental: {
    cpus: 1,
    optimizePackageImports: ["lucide-react"],
  },
  // En-têtes de sécurité de toutes les pages (CSP, anti-clickjacking…) : voir src/config/securityHeaders.ts
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders() },
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
    ];
  },
  // Anciens liens imprimés sur les factures (/verify-invoice?ref=FAC-…) → page de vérification actuelle
  async redirects() {
    return [
      {
        source: "/verify-invoice",
        has: [{ type: "query", key: "ref", value: "(?<ref>FAC-[0-9A-Za-z-]+)" }],
        destination: "/factures/:ref/verification",
        permanent: true,
      },
    ];
  },
  // Développement et prévisualisations (NEXT_PUBLIC_API_URL vide) : /api/* est relayé vers le backend Rust, en même
  // origine (cookie de session SameSite=Lax + vérification Origin). En production le navigateur appelle directement
  // https://api.senauratech.com (NEXT_PUBLIC_API_URL), pour que le backend voie la vraie IP de chaque visiteur.
  // Par défaut le vrai backend (Render) ; `API_BACKEND_URL` le remplace (ex. http://127.0.0.1:3001 pour un backend
  // local). Variable serveur : jamais envoyée au navigateur.
  async rewrites() {
    const backend = process.env.API_BACKEND_URL || "https://api-sat-rust.onrender.com";

    return [
      {
        source: "/api/:path*",
        destination: `${backend.replace(/\/+$/, "")}/api/:path*`,
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: "malick-dev-web",
  project: "sen-aura-tech-frontend",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  // Erreurs envoyées via le site (/monitoring) : les bloqueurs de publicité ne les arrêtent plus en chemin.
  tunnelRoute: "/monitoring",
  release: {
    setCommits: {
      auto: true,
      ignoreMissing: true,
      ignoreEmpty: true,
    },
    deploy: process.env.VERCEL_ENV ? { env: process.env.VERCEL_ENV } : undefined,
  },
});
