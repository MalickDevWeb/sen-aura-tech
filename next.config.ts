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
  // Mode « http » : /api/* est relayé vers le backend en même origine (cookies SameSite=Lax + vérification Origin) :
  // local en développement, `API_BACKEND_URL` (ou Render par défaut) en production. En mode démo, aucun relais.
  async rewrites() {
    const backend =
      process.env.NODE_ENV === "development"
        ? `http://127.0.0.1:${process.env.API_PORT || "3001"}`
        : process.env.API_BACKEND_URL ||
          (process.env.NEXT_PUBLIC_API_MODE === "http" ? "https://api-sat-rust.onrender.com" : "");
    if (!backend) {
      return [];
    }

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
  release: {
    setCommits: {
      auto: true,
      ignoreMissing: true,
      ignoreEmpty: true,
    },
    deploy: process.env.VERCEL_ENV ? { env: process.env.VERCEL_ENV } : undefined,
  },
});
