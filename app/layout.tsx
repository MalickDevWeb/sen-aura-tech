import type { Metadata } from "next";
import { Montserrat, Plus_Jakarta_Sans } from "next/font/google";
import "@/index.css";
import { THEME_INIT_SCRIPT } from "@/shared/state/theme-script";

// Polices de la charte, exposées en variables CSS (voir src/styles/tokens.css)
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-jakarta", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-montserrat", display: "swap" });

export const metadata: Metadata = {
  title: "SEN AURA TECH",
  description: "Solutions numériques, infrastructures, formations et marketplace au Sénégal.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${jakarta.variable} ${montserrat.variable}`} suppressHydrationWarning>
      <head>
        {/* Thème clair/sombre appliqué avant le rendu (pas de clignotement) */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
