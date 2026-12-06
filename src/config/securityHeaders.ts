/**
 * En-têtes de sécurité HTTP de toutes les pages (posés par next.config.ts → headers()).
 *
 * - `Content-Security-Policy` :
 *   - `frame-ancestors 'none'` : le site ne s'affiche jamais dans un cadre d'un autre site (clickjacking) ;
 *   - `connect-src` : le navigateur n'appelle que le site, les services de l'API (NEXT_PUBLIC_API_URL*), Cloudinary
 *     (téléversement signé ; lecture des images `res.cloudinary.com` pour les exports PNG / PDF, qui les relisent
 *     par `fetch`) et Sentry : un script injecté ne pourrait pas envoyer de données ailleurs ;
 *   - `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` : ni plugin, ni `<base>` détourné, ni formulaire
 *     envoyé hors du site ;
 *   - images, vidéos et cadres en `https:` : contenus des cours (YouTube, vidéos), carte Google, visuels choisis par
 *     l'admin par URL ;
 *   - scripts et styles `'unsafe-inline'` : Next.js écrit des scripts en ligne (démarrage, thème) sans nonce.
 * - `X-Frame-Options: DENY` (anciens navigateurs), `X-Content-Type-Options: nosniff`, `Referrer-Policy`,
 *   `Permissions-Policy` (ni caméra, ni micro, ni position). HSTS est déjà posé par Vercel.
 */

const DEVELOPPEMENT = process.env.NODE_ENV !== "production";

/** Origines des services de l'API connues à la construction (NEXT_PUBLIC_API_URL et NEXT_PUBLIC_API_URL_<DOMAINE>). */
function originesApi(): string[] {
  const origines = new Set<string>(["https://api.senauratech.com"]);
  for (const [nom, valeur] of Object.entries(process.env)) {
    if (!nom.startsWith("NEXT_PUBLIC_API_URL") || !valeur) continue;
    try {
      origines.add(new URL(valeur).origin);
    } catch {
      // Valeur illisible : ignorée ici (contexts.ts la signale à l'usage).
    }
  }
  return [...origines];
}

function politiqueDeContenu(): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(DEVELOPPEMENT ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", "https:"],
    "media-src": ["'self'", "blob:", "https:"],
    "font-src": ["'self'", "data:"],
    "frame-src": ["'self'", "https:"],
    "worker-src": ["'self'", "blob:"],
    "connect-src": [
      "'self'",
      ...originesApi(),
      "https://api.cloudinary.com",
      "https://res.cloudinary.com",
      "https://*.sentry.io",
      ...(DEVELOPPEMENT ? ["ws:", "http://127.0.0.1:*", "http://localhost:*"] : []),
    ],
    "frame-ancestors": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
  };
  return Object.entries(directives)
    .map(([nom, valeurs]) => `${nom} ${valeurs.join(" ")}`)
    .join("; ");
}

export function securityHeaders(): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: politiqueDeContenu() },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  ];
}
