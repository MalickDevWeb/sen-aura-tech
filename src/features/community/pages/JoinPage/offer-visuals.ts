/**
 * Image d'une carte d'offre : l'offre n'a pas de photo, on choisit celle du métier d'après son titre (développement,
 * réseaux, commercial, formation, conseil…), sinon celle de l'équipe.
 */
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";

const BY_TOPIC: { words: RegExp; src: string }[] = [
  {
    words:
      /d[ée]velopp|web|mobile|logiciel|full.?stack|front|back.?end|data|\bia\b|intelligence|cloud|devops|design|ux|ui/i,
    src: "/images/pages/banner-code.webp",
  },
  {
    words:
      /r[ée]seau|fibre|cam[ée]ra|vid[ée]o|[ée]lectri|solaire|technicien|install|c[âa]bl|s[ée]curit[ée]|maintenance/i,
    src: "/images/pages/infrastructures.webp",
  },
  {
    words: /commercial|vente|marketing|communication|community|client|business/i,
    src: "/images/pages/marketplace.webp",
  },
  { words: /format|enseign|mentor|p[ée]dagog|coach|academy/i, src: "/images/pages/academy.webp" },
  {
    words: /conseil|projet|audit|gestion|chef|strat[ée]g|rh|ressources|admin|compta/i,
    src: "/images/pages/conseil.webp",
  },
];

const TEAM = "/images/pages/rejoindre-equipe.webp";

export const offerVisual = (offer: Pick<PublicOfferDTO, "title" | "type" | "imageUrl">): string =>
  offer.imageUrl ??
  BY_TOPIC.find((t) => t.words.test(offer.title))?.src ??
  (offer.type === "BENEVOLAT" ? TEAM : "/images/pages/solutions.webp");

export const offerApplicationHref = (email: string, title: string): string => {
  const subject = `Candidature — ${title}`;
  const body = `Bonjour,\n\nJe vous adresse ma candidature pour l'offre « ${title} ».\n\nVeuillez trouver mon CV en pièce jointe.\n\nCordialement,`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
