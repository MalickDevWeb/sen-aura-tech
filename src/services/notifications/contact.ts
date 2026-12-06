/**
 * Canal de contact (adaptateur) : SEUL endroit qui fabrique un lien WhatsApp ou ouvre une page extérieure.
 * Les écrans ne construisent jamais `wa.me/…` et n'appellent jamais `window.open` eux-mêmes (règle R6) :
 * changer de canal (WhatsApp Business API, SMS, centre d'appel) se fera ici, sans toucher aux écrans.
 */
import { getActiveSystemConfig } from "@/config/system-config";
import { PORTAL_URL } from "./messages/account";

/** Numéro WhatsApp de secours si l'administration n'en a pas renseigné. */
export const DEFAULT_BUSINESS_WHATSAPP = "221705334611";

/** Numéro au format international sans « + » (Sénégal : 221 + 9 chiffres). */
export function normalizeWhatsAppNumber(phone: string): string {
  // « 00 » = préfixe international composé au clavier (00221…) : wa.me veut le numéro sans lui
  const digits = (phone || "").replace(/\D/g, "").replace(/^00/, "");
  if (digits.startsWith("221") && digits.length === 12) return digits;
  if (digits.length === 9) return `221${digits}`;
  return digits || DEFAULT_BUSINESS_WHATSAPP;
}

/** Numéro WhatsApp de SEN AURA TECH (Paramètres → Contacts), sinon le numéro par défaut. */
export function businessWhatsApp(): string {
  try {
    const c = getActiveSystemConfig().contacts;
    return normalizeWhatsAppNumber(c?.whatsapp || c?.phone || DEFAULT_BUSINESS_WHATSAPP);
  } catch {
    return DEFAULT_BUSINESS_WHATSAPP;
  }
}

/** Lien « écrire sur WhatsApp » vers un numéro, avec un message prérempli. */
export function whatsappLink(phone: string, text = ""): string {
  const base = `https://wa.me/${normalizeWhatsAppNumber(phone)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/**
 * Lien WhatsApp vers une personne (client, ambassadeur, partenaire…) : vide si son numéro est absent ou incomplet,
 * pour ne jamais retomber sur le numéro de SEN AURA TECH.
 */
export function personWhatsAppLink(phone: string | null | undefined, text = ""): string {
  return (phone || "").replace(/\D/g, "").length >= 9 ? whatsappLink(phone!, text) : "";
}

/**
 * Message prérempli du bouton WhatsApp du site : le visiteur n'a plus qu'à décrire son besoin.
 * Le lien du site fait apparaître dans WhatsApp une carte d'aperçu (logo, bannière, titre) tirée des balises Open Graph.
 */
export const WHATSAPP_WELCOME_MESSAGE = `Bonjour SEN AURA TECH, j'aimerais avoir plus d'informations.\n${PORTAL_URL}`;

/** Lien du bouton WhatsApp du site : numéro de SEN AURA TECH (ou celui de secours) et message d'accueil. */
export function welcomeWhatsAppLink(phone = ""): string {
  const valid = phone.replace(/\D/g, "").length >= 9;
  return whatsappLink(valid ? phone : DEFAULT_BUSINESS_WHATSAPP, WHATSAPP_WELCOME_MESSAGE);
}

/** Lien « partager sur WhatsApp » : l'utilisateur choisit lui-même le destinataire. */
export function whatsappShareLink(text: string): string {
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
}

/** Lien vers le WhatsApp de SEN AURA TECH (support, paiement manuel, demande). */
export function supportWhatsAppLink(text = ""): string {
  return whatsappLink(businessWhatsApp(), text);
}

/** Ouvre une page extérieure dans un nouvel onglet, sans lui donner accès à la nôtre. */
export function openExternal(url: string): void {
  if (typeof window === "undefined" || !/^https:\/\//.test(url)) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

/** Redirige l'onglet courant vers une page de paiement extérieure (https uniquement). */
export function navigateExternal(url: string): void {
  if (typeof window === "undefined" || !/^https:\/\//.test(url)) return;
  window.location.assign(url);
}
