import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "@/index.css";
import { THEME_INIT_SCRIPT } from "@/shared/state/theme-script";
import { DOM_TRANSLATE_GUARD_SCRIPT } from "@/shared/state/dom-translate-guard";
import { SITE_URL } from "@/app/router/seo";
import { fetchSocialLinksForStructuredData, structuredDataForSite } from "@/app/router/structured-data";

// Polices de la charte, hébergées avec le site (paquets @fontsource-variable) : aucun téléchargement chez Google
// au moment du build ni à l'affichage. Exposées en variables CSS (voir src/styles/tokens.css).
// Le jeu « latin » couvre le français ; « latin-ext » complète les caractères rares (œ, Œ…).
const jakarta = localFont({
  src: "../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-jakarta",
  display: "swap",
});
const jakartaExt = localFont({
  src: "../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-ext-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-jakarta-ext",
  display: "swap",
  preload: false,
});
const montserrat = localFont({
  src: "../node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-montserrat",
  display: "swap",
});

// Accroches « manuscrites » (italique élégant), chargée seulement quand une page l'utilise.
const playfairItalic = localFont({
  src: "../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-italic.woff2",
  weight: "400 900",
  style: "italic",
  variable: "--font-playfair-italic",
  display: "swap",
  preload: false,
});

/**
 * Téléphones : largeur de l'appareil et `viewport-fit=cover`, indispensable pour que les iPhone (encoche, coins arrondis,
 * barre d'accueil) fournissent leurs marges de sécurité `env(safe-area-inset-*)`, utilisées par l'en-tête, la barre du bas
 * et les boutons flottants : rien ne colle au bord ni ne passe sous l'encoche.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#071a33" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "SEN AURA TECH", template: "%s | SEN AURA TECH" },
  description: "Solutions numériques, infrastructures, formations et marketplace au Sénégal.",
  applicationName: "SEN AURA TECH",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SEN AURA TECH",
  },
  icons: { icon: "/favicon.ico", apple: "/apple-touch-icon.png" },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const socialLinks = await fetchSocialLinksForStructuredData();
  return (
    <html
      lang="fr"
      className={`${jakarta.variable} ${jakartaExt.variable} ${montserrat.variable} ${playfairItalic.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Thème clair/sombre appliqué avant le rendu (pas de clignotement) */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: DOM_TRANSLATE_GUARD_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredDataForSite(socialLinks)).replace(/</g, "\\u003c"),
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
