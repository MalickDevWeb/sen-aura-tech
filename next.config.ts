import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ["lucide-react"],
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

export default nextConfig;