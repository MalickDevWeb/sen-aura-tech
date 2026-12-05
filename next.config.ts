import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ["lucide-react"],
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
  // Développement en mode « http » : /api/* est relayé vers le backend local (futur serveur Rust).
  // En mode démo (par défaut), aucun appel ne part vers /api.
  async rewrites() {
    if (process.env.NODE_ENV !== "development") {
      return [];
    }

    return [
      {
        source: "/api/:path*",
        destination: `http://127.0.0.1:${process.env.API_PORT || "3001"}/api/:path*`,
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
  release: {
    setCommits: {
      auto: true,
      ignoreMissing: true,
      ignoreEmpty: true,
    },
    deploy: process.env.VERCEL_ENV ? { env: process.env.VERCEL_ENV } : undefined,
  },
});
