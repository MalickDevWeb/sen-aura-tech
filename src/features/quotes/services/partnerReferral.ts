/**
 * Partenaire apporteur (`?partenaire=<CODE>`, lien ou QR code du badge) : mémorisé 30 jours via @/shared/storage,
 * puis joint en `partnerCode` aux demandes de devis. Seul un partenaire VALIDE vérifié (GET /api/partners/verify/:id)
 * est mémorisé ; un code mal formé, inconnu ou suspendu est ignoré sans rien bloquer.
 */
import { appStorage } from "@/shared/storage";
import { partnersApi } from "@/services/api/endpoints/partners";
import { PARTNER_LINK_PARAM } from "@/services/api/contract/domains/quotes";
import { PARTNER_CODE_RE } from "@/services/api/contract/domains/quotes/partner-code";

const STORAGE_KEY = "sat_partner_referrer";
const TTL_MS = 30 * 86_400_000;

interface PartnerReferrer {
  code: string;
  name?: string;
  at: string;
}

const normalize = (raw: unknown): string | null => {
  const code = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  return PARTNER_CODE_RE.test(code) ? code : null;
};

/** Code partenaire mémorisé et encore valable (ou null). */
export function readPartnerReferrer(): PartnerReferrer | null {
  const saved = appStorage.local.getJSON<Partial<PartnerReferrer> | null>(STORAGE_KEY, null);
  const code = normalize(saved?.code);
  const at = Date.parse(String(saved?.at || ""));
  if (!saved) return null;
  if (!code || !Number.isFinite(at) || Date.now() - at > TTL_MS) {
    appStorage.local.remove(STORAGE_KEY); // expiré ou illisible : oublié
    return null;
  }
  return { code, name: typeof saved.name === "string" ? saved.name : undefined, at: String(saved.at) };
}

/** Arrivée sur le site : `?partenaire=<CODE>` vérifié puis mémorisé s'il s'agit d'un partenaire actif. */
export async function capturePartnerFromUrl(search: string): Promise<PartnerReferrer | null> {
  const code = normalize(new URLSearchParams(search).get(PARTNER_LINK_PARAM));
  if (!code) return null;
  const known = readPartnerReferrer();
  if (known?.code === code) return known;
  const res = await partnersApi.verify(code);
  const card = res.ok ? res.data?.partner : undefined;
  if (!card?.active) return null;
  const value: PartnerReferrer = { code: card.partnerId || code, name: card.companyName, at: new Date().toISOString() };
  appStorage.local.setJSON(STORAGE_KEY, value);
  return value;
}

/** Le serveur a ignoré le code (partenaire plus actif) : on l'oublie pour les prochaines demandes. */
export function forgetPartnerReferrer(): void {
  appStorage.local.remove(STORAGE_KEY);
}
