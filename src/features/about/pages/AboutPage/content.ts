import { Building2, Eye, GraduationCap, Hammer, ShieldCheck, Store, Target, UserRound, Wrench } from "lucide-react";

/* ---------------- Contenu : qui sommes-nous, pour qui, mission, nos rôles ---------------- */

/** Phrase d'accroche (hero et « Qui sommes-nous ? »). */
export const PROMISE =
  "SEN AURA TECH bâtit, depuis le Sénégal et pour l'Afrique, un écosystème où entreprises, professionnels et talents grandissent ensemble : on y trouve un expert, on s'y forme, on y vend, on y gagne sa vie, et chaque transaction est sûre et vérifiable.";

export const KEY_FACTS = [
  { value: "4", label: "métiers réunis" },
  { value: "6", label: "profils : client, pro, vendeur…" },
  { value: "3", label: "cofondateurs" },
];

/** Ce qui manque aujourd'hui → ce que nous apportons. */
export const AUDIENCES = [
  {
    who: "Entreprises et institutions",
    need: "Un interlocuteur fiable pour le numérique, les réseaux, la sécurité et l'énergie.",
    answer: "Un devis clair, un suivi en ligne et une facture officielle vérifiable.",
    Icon: Building2,
  },
  {
    who: "Particuliers",
    need: "Un technicien sérieux, au bon prix, et un recours si le travail est mal fait.",
    answer: "Des professionnels certifiés, des avis réels et un support qui répond.",
    Icon: UserRound,
  },
  {
    who: "Techniciens et commerçants",
    need: "Des clients réguliers, une vitrine crédible et un paiement garanti.",
    answer: "Des missions, une boutique en ligne et des paiements Wave et Orange Money.",
    Icon: Wrench,
  },
  {
    who: "Jeunes et reconvertis",
    need: "Une formation pratique qui mène à un vrai travail.",
    answer: "L'Academy, un certificat au numéro unique et des missions réelles.",
    Icon: GraduationCap,
  },
];

/** Mission et vision. */
export const MISSION_VISION = [
  {
    title: "Notre mission",
    text: "Rendre le numérique utile et accessible au Sénégal et en Afrique, en transformant des besoins concrets en solutions simples, fiables et durables.",
    Icon: Target,
  },
  {
    title: "Notre vision",
    text: "Bâtir un écosystème digital africain de référence, où entreprises, professionnels et talents grandissent ensemble.",
    Icon: Eye,
  },
];

/** Au-delà d'une entreprise tech : quatre rôles qui se renforcent. */
export const ROLES = [
  {
    title: "Un bâtisseur",
    text: "Nous concevons, installons et maintenons : logiciels et IA, réseaux, vidéosurveillance, énergie solaire, conseil et audit.",
    cta: "Voir nos services",
    tab: "services",
    Icon: Hammer,
  },
  {
    title: "Une école",
    text: "L'Academy forme par la pratique, jusqu'au certificat vérifiable et aux premières missions.",
    cta: "Découvrir l'Academy",
    tab: "academy",
    Icon: GraduationCap,
  },
  {
    title: "Une place de marché",
    text: "Boutique multi-vendeurs, professionnels certifiés, réservations et missions, payés par mobile money.",
    cta: "Trouver un professionnel",
    tab: "marketplace",
    Icon: Store,
  },
  {
    title: "Un tiers de confiance",
    text: "Nous certifions les professionnels, sécurisons les paiements et rendons chaque document vérifiable.",
    cta: "Découvrir l'écosystème",
    tab: "ecosystem",
    Icon: ShieldCheck,
  },
];
