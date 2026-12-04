import {
  Award,
  BadgeCheck,
  Banknote,
  CalendarClock,
  ClipboardList,
  FileCheck2,
  FileText,
  Flag,
  Globe2,
  HeartHandshake,
  Lightbulb,
  Lock,
  MapPinned,
  QrCode,
  Rocket,
  Search,
  Smartphone,
  TrendingUp,
  Users,
} from "lucide-react";

/* ---------------- Contenu : confiance, impact, ambitions, valeurs, programmes ---------------- */

/** La confiance comme fondation : chaque action laisse une preuve vérifiable. */
export const TRUST = [
  {
    title: "Paiements sûrs",
    text: "Wave et Orange Money, confirmés par l'opérateur, jamais par un simple clic. Pas de double paiement.",
    Icon: Smartphone,
  },
  {
    title: "Documents vérifiables",
    text: "Chaque facture et chaque certificat porte un numéro unique et un QR code, vérifiables en ligne.",
    Icon: QrCode,
  },
  {
    title: "Professionnels certifiés",
    text: "Profils validés par notre équipe, badges contrôlables en un scan, avis laissés après une vraie prestation.",
    Icon: BadgeCheck,
  },
  {
    title: "Données protégées",
    text: "Chacun ne voit que ses données. Un compte supprimé est anonymisé. Les actions d'administration sont tracées.",
    Icon: Lock,
  },
  {
    title: "Règles stables",
    text: "Commissions et barèmes datés : le taux du jour d'une vente reste celui de cette vente.",
    Icon: CalendarClock,
  },
];

/** Ce que nous changeons au-delà de nos clients. */
export const IMPACT = [
  { title: "Emploi", text: "Des missions régulières pour les techniciens et indépendants.", Icon: Users },
  { title: "Compétences", text: "Des jeunes formés par la pratique, avec un certificat reconnu.", Icon: Award },
  {
    title: "Inclusion financière",
    text: "Commerçants et indépendants encaissent et sont payés par mobile money.",
    Icon: Banknote,
  },
  { title: "Formalisation", text: "Chaque vente et prestation laisse une facture vérifiable.", Icon: FileCheck2 },
  { title: "Territoires", text: "Des services dans les régions, pas seulement à Dakar.", Icon: MapPinned },
];

/** Nos ambitions en trois horizons. */
export const HORIZONS = [
  {
    n: "01",
    title: "Lancer au Sénégal",
    text: "Paiements réels, premiers professionnels, vendeurs et formateurs certifiés, premières formations et premiers projets d'entreprise.",
    Icon: Flag,
  },
  {
    n: "02",
    title: "Couvrir tout le pays",
    text: "Présence dans les régions, réseau d'ambassadeurs et de partenaires actif, apprenants de l'Academy placés en mission.",
    Icon: TrendingUp,
  },
  {
    n: "03",
    title: "Rayonner en Afrique",
    text: "D'autres pays, une référence de confiance numérique, et des entreprises nées de l'Academy et du réseau.",
    Icon: Globe2,
  },
];

export const VALUES = [
  { title: "Innovation", text: "Des solutions modernes, pensées pour le terrain.", Icon: Lightbulb },
  { title: "Excellence", text: "Des pros vérifiés et un travail soigné.", Icon: Award },
  { title: "Solidarité", text: "Une communauté qui fait grandir chacun.", Icon: HeartHandshake },
  { title: "Confiance", text: "Une preuve vérifiable pour chaque promesse.", Icon: BadgeCheck },
];

export const PROGRAMS = [
  { tab: "ecosystem", title: "Partenaires & Écosystème", text: "Apportez des projets et touchez une commission." },
  {
    tab: "ambassadeur",
    title: "Programme Ambassadeurs",
    text: "Recommandez nos solutions et touchez des commissions.",
  },
  {
    tab: "une_semaine_une_solution",
    title: "1 Semaine = 1 Application",
    text: "Chaque semaine, une solution livrée et opérationnelle.",
  },
];

/** « Vous avez un projet ? » */
export const PROJECT_STEPS = [
  { title: "Vous nous présentez votre besoin", Icon: ClipboardList },
  { title: "Nous étudions votre projet", Icon: Search },
  { title: "Nous vous proposons une offre chiffrée", Icon: FileText },
  { title: "Nous réalisons et vous accompagnons", Icon: Rocket },
];
