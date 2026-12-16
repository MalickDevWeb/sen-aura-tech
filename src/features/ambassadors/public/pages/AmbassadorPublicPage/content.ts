import {
  BadgePercent,
  BarChart3,
  BookOpen,
  FileCheck2,
  Handshake,
  LayoutGrid,
  QrCode,
  Send,
  ShieldCheck,
  Smartphone,
  Trophy,
  UserPlus,
  Wallet,
} from "lucide-react";

/** Contenus éditoriaux de la page publique du Programme Ambassadeurs. */
export const HIGHLIGHTS = [
  { value: "Jusqu'à 20 %", label: "de commission par contrat", Icon: BadgePercent },
  { value: "Wave & Orange Money", label: "pour vos retraits", Icon: Smartphone },
  { value: "Premier déclarant", label: "prospect protégé à votre nom", Icon: ShieldCheck },
  { value: "6 pôles", label: "de solutions à recommander", Icon: LayoutGrid },
];

export const STEPS = [
  { title: "Candidatez", text: "Remplissez le formulaire en 4 étapes : coordonnées, expérience, réseau et motivation.", Icon: Send },
  { title: "Recevez votre matricule", text: "Après validation, vous obtenez votre matricule, votre lien personnel, votre QR code et le kit marketing.", Icon: FileCheck2 },
  { title: "Déclarez vos prospects", text: "Enregistrez chaque entreprise intéressée dans votre espace : elle est horodatée et attribuée à vous.", Icon: UserPlus },
  { title: "Touchez vos commissions", text: "Après encaissement confirmé de l'acompte du client, votre commission est validée. Demandez ensuite votre retrait.", Icon: Wallet },
];

export const BENEFITS = [
  { title: "Lien et QR code personnels", text: "Chaque contact venu par votre lien ou votre carte d'ambassadeur vous est rattaché.", Icon: QrCode },
  { title: "Kit marketing officiel", text: "Présentations, affiches, brochures, logos et messages prêts à partager.", Icon: BookOpen },
  { title: "Catalogue de solutions", text: "Applications, ERP, vidéosurveillance, solaire, formations : des offres claires à présenter.", Icon: LayoutGrid },
  { title: "Suivi en temps réel", text: "Suivez l'avancement de chaque prospect, du premier contact à la signature.", Icon: BarChart3 },
  { title: "Classement du réseau", text: "Comparez vos résultats et faites-vous remarquer parmi les meilleurs apporteurs.", Icon: Trophy },
  { title: "Accompagnement commercial", text: "Nos équipes techniques prennent le relais pour l'étude, le devis et la réalisation.", Icon: Handshake },
];

export const FAQ = [
  {
    q: "Qui peut devenir ambassadeur ?",
    a: "Toute personne disposant d'un réseau professionnel : commerciaux, consultants, entrepreneurs, techniciens, enseignants, étudiants… Aucune compétence technique n'est requise : nos équipes s'occupent de l'étude et de la réalisation.",
  },
  { q: "L'inscription est-elle payante ?", a: "Non. La candidature et l'accès à l'espace ambassadeur sont gratuits. Une commission est calculée sur les projets apportés selon le barème en vigueur." },
  {
    q: "Comment ma commission est-elle calculée ?",
    a: "Elle est calculée sur le montant du projet signé, selon le barème ci-dessus (de 10 % à 20 %). Elle est validée après encaissement confirmé de l'acompte du client et apparaît alors dans votre espace.",
  },
  {
    q: "Comment suis-je payé ?",
    a: "Depuis l'onglet « Commissions » de votre espace, vous demandez le retrait de votre solde validé par Wave, Orange Money ou virement bancaire. L'équipe financière traite la demande et vous communique la référence du versement.",
  },
  {
    q: "Que se passe-t-il si deux ambassadeurs présentent le même client ?",
    a: "La règle du premier déclarant s'applique : le prospect est attribué à l'ambassadeur qui l'a enregistré en premier sur la plateforme, avec horodatage. Déclarez donc vos prospects avant toute démarche commerciale.",
  },
  { q: "Combien de temps prend la validation de ma candidature ?", a: "Notre équipe étudie chaque dossier individuellement et vous répond par email et WhatsApp. Vous pouvez nous contacter à tout moment pour suivre votre demande." },
];

export const PRESETS = [
  { label: "Site web", amount: 500_000 },
  { label: "ERP / application", amount: 1_500_000 },
  { label: "Caméras & solaire", amount: 3_000_000 },
  { label: "Projet SI", amount: 5_000_000 },
];
