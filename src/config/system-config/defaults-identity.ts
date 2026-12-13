/** Configuration d'usine : identité (marque, contacts, mentions légales, réseaux sociaux). */
import type { SystemConfig } from "./types";
import { legacySocialLinks } from "./social-links";

export const DEFAULT_BRANDING: SystemConfig["branding"] = {
  name: "SEN AURA TECH",
  acronym: "SAT",
  tagline: "INNOVER • CONNECTER • TRANSFORMER",
  slogan: "SEN-AURA-TECH — Le digital au service des entreprises, des compétences et des opportunités",
  vision:
    "La première plateforme africaine réunissant solutions numériques, infrastructures techniques, prestations de professionnels, formation et opportunités professionnelles.",
  topBanner: {
    enabled: false,
    text: "Rejoignez le Programme Officiel Ambassadeurs & Partenaires SEN-AURA-TECH 2026",
    badge: "NOUVEAU",
    linkText: "En savoir plus",
    linkTab: "ambassadeur",
    badgeColor: "bg-gold-500 text-navy-950",
  },
};
export const DEFAULT_CONTACTS: SystemConfig["contacts"] = {
  phone: "+221 70 533 46 11",
  whatsapp: "+221 70 533 46 11",
  email: "senauratech@gmail.com",
  supportEmail: "support@senauratech.sn",
  recruitmentEmail: "carrieres@senauratech.sn",
  address: "Avenue Léopold Sédar Senghor, Thiès, Sénégal",
  city: "Thiès",
  country: "Sénégal",
  openingHours: "Lundi - Samedi : 08h00 - 19h00 (Service Client 24/7 en ligne)",
  googleMapsEmbedUrl: "https://maps.google.com/?q=Thies+Senegal",
};
export const DEFAULT_LEGAL: SystemConfig["legal"] = {
  companyName: "SEN AURA TECH",
  legalForm: "",
  headOffice: "",
  ninea: "",
  rccm: "",
  publicationDirector: "",
  dataProtectionEmail: "",
  cdpDeclaration: "",
  hostName: "Vercel Inc.",
  hostAddress: "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
};
const DEFAULT_SOCIALS_BASE = {
  linkedin: "https://www.linkedin.com/in/senauratech",
  twitter: "https://x.com/senauratech",
  x: "https://x.com/senauratech",
  instagram: "https://www.instagram.com/senauratech",
  youtube: "https://www.youtube.com/channel/UCHgfiEEEzZ5-0BPgK1QvUOg",
  facebook: "https://www.facebook.com/senauratech/",
  tiktok: "https://www.tiktok.com/@senauratech5",
  whatsappGroup: "https://chat.whatsapp.com/LK5n8rhjbtfD4RVMeeZmon?s=cl&p=a&ilr=4",
  whatsappChannel: "https://chat.whatsapp.com/LK5n8rhjbtfD4RVMeeZmon?s=cl&p=a&ilr=4",
  telegramChannel: "https://t.me/senauratech",
  whatsappQrCodeImage: "",
};

export const DEFAULT_SOCIALS: SystemConfig["socials"] = {
  ...DEFAULT_SOCIALS_BASE,
  links: legacySocialLinks(DEFAULT_SOCIALS_BASE),
};
