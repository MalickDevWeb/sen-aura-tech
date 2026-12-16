/** Sections « Plateforme » : Academy, Notifications, Sécurité et maintenance. */
import { Bell, Eye, GraduationCap, HandHeart, ShieldCheck } from "lucide-react";
import type { BootcampItem } from "@/config/system-config";
import type { CollectionDef, SectionDef } from "../types";
import { NOT_WIRED } from "./business";

const newBootcamp = (): BootcampItem => ({
  id: `bootcamp-${Date.now()}`,
  title: "",
  duration: "",
  tag: "",
  desc: "",
  active: true,
});

const bootcampsCollection: CollectionDef = {
  path: "academy.bootcamps.items",
  itemName: "bootcamp",
  addLabel: "Ajouter un bootcamp",
  empty: {
    title: "Aucun bootcamp enregistré",
    text: "Ajoutez votre premier bootcamp intensif pour l'afficher sur la page Academy.",
  },
  reorder: true,
  flags: [{ key: "active", onLabel: "Actif", offLabel: "Masqué", icon: Eye, defaultOn: true }],
  prepare: (item: BootcampItem) => ({ ...item, active: item.active !== false }),
  newItem: newBootcamp,
  duplicate: (item: BootcampItem) => ({
    ...item,
    id: `bootcamp-${Date.now()}`,
    title: `${item.title} (copie)`,
  }),
  summary: (b: BootcampItem) => ({
    title: b.title || "Bootcamp sans titre",
    subtitle: b.desc,
    meta: [b.tag, b.duration].filter(Boolean).join(" · ") || undefined,
  }),
  fields: [
    { kind: "text", path: "title", label: "Titre du bootcamp", required: true, wide: true, placeholder: "Ex. Bootcamp Web Fullstack Next.js" },
    { kind: "text", path: "tag", label: "Badge / Domaine", required: true, placeholder: "Ex. Code & Cloud" },
    { kind: "text", path: "duration", label: "Durée", required: true, placeholder: "Ex. 12 semaines" },
    { kind: "textarea", path: "desc", label: "Description courte", required: true, rows: 3, wide: true },
  ],
};

export const academySection: SectionDef = {
  id: "academy",
  label: "Academy, bootcamps et certificats",
  icon: GraduationCap,
  description: "Bootcamps intensifs, signataire des certificats et règles de validation des formations.",
  roots: ["academy"],
  groups: [
    {
      title: "Bootcamps intensifs — En-tête",
      description: "Titre, description et badges d'avantages affichés en haut de l'onglet Bootcamps.",
      fields: [
        { kind: "text", path: "academy.bootcamps.title", label: "Titre", placeholder: "Bootcamps intensifs" },
        { kind: "textarea", path: "academy.bootcamps.subtitle", label: "Description", rows: 2 },
        { kind: "list", path: "academy.bootcamps.perks", label: "Points forts (badges)", placeholder: "Ex. Projets réels d'entreprises" },
      ],
    },
    {
      title: "Catalogue des bootcamps",
      description: "Créez, modifiez, masquez ou supprimez les bootcamps intensifs affichés sur l'Academy.",
      collection: bootcampsCollection,
    },
    {
      title: "Certificats",
      description:
        "Le signataire figure sur les certificats d'une formation sans formateur désigné. Le seuil de réussite s'applique aux quiz et évaluations. La délivrance automatique crée le certificat dès 100 % de progression.",
      fields: [
        { kind: "text", path: "academy.certificateSignerName", label: "Nom du signataire" },
        { kind: "text", path: "academy.certificateSignerRole", label: "Fonction du signataire" },
        {
          kind: "number",
          path: "academy.passingScorePercent",
          label: "Seuil de réussite",
          suffix: "%",
          min: 0,
          max: 100,
        },
        {
          kind: "toggle",
          path: "academy.autoIssueCertificatesOn100Percent",
          label: "Délivrance automatique",
          hint: "Certificat généré à 100 % de progression.",
        },
      ],
    },
  ],
};

export const notificationsSection: SectionDef = {
  id: "notifications",
  label: "Notifications (Brevo)",
  icon: Bell,
  description: "Configurez qui reçoit les e-mails via Brevo et quels événements déclenchent un envoi.",
  roots: ["notifications"],
  groups: [
    {
      title: "Destinataires (entre qui et qui)",
      description: "Définissez les adresses de l'équipe qui reçoivent les alertes et si les clients reçoivent leurs confirmations.",
      fields: [
        {
          kind: "text",
          type: "email",
          path: "notifications.adminNotificationEmail",
          label: "E-mail principal de l'équipe / direction",
          wide: true,
        },
        {
          kind: "text",
          path: "notifications.extraNotificationEmails",
          label: "Autres destinataires en copie (séparés par virgule)",
          placeholder: "ex. commercial@senauratech.com, technique@senauratech.com",
          wide: true,
        },
        {
          kind: "toggle",
          path: "notifications.notifyClientByEmail",
          label: "Envoyer aussi les e-mails aux clients, pros, ambassadeurs et apprenants",
          hint: "Désactivez si vous souhaitez uniquement recevoir les alertes internes.",
        },
      ],
    },
    {
      title: "Événements déclencheurs",
      description: "Choisissez exactement ce qui nécessite l'envoi d'un e-mail automatique.",
      fields: [
        { kind: "toggle", path: "notifications.notifyAdminOnQuote", label: "Nouveau devis, projet ou proposition" },
        { kind: "toggle", path: "notifications.notifyAdminOnOrder", label: "Nouvelle commande boutique / paiement" },
        { kind: "toggle", path: "notifications.notifyAdminOnAmbassador", label: "Ambassadeurs (candidature, validation, commission)" },
        { kind: "toggle", path: "notifications.notifyAdminOnCv", label: "Recrutement / nouveau CV" },
        { kind: "toggle", path: "notifications.notifyAdminOnPartner", label: "Partenaires (candidature, projet payé)" },
        { kind: "toggle", path: "notifications.notifyAdminOnSupport", label: "Support (nouveau ticket / message)" },
        { kind: "toggle", path: "notifications.notifyAdminOnMission", label: "Missions & interventions (annulation / suivi)" },
        { kind: "toggle", path: "notifications.notifyAdminOnDelegation", label: "Équipe & délégations de droits" },
      ],
    },
  ],
};

export const donationsSection: SectionDef = {
  id: "donations",
  label: "Collecte de dons",
  icon: HandHeart,
  description: "Texte public de la page Dons et objectif général de collecte.",
  roots: ["donations"],
  groups: [
    {
      title: "Présentation de la collecte",
      description: "Les objectifs des projets se règlent depuis Projets & Réalisations.",
      fields: [
        { kind: "text", path: "donations.title", label: "Titre" },
        { kind: "textarea", path: "donations.description", label: "Présentation", rows: 3 },
        { kind: "textarea", path: "donations.useOfFunds", label: "Utilisation des dons", rows: 4, wide: true },
        {
          kind: "number",
          path: "donations.goalFCFA",
          label: "Objectif général",
          suffix: "FCFA (0 = sans objectif)",
          min: 0,
          max: 1_000_000_000,
        },
      ],
    },
  ],
};

export const securitySection: SectionDef = {
  id: "security",
  label: "Sécurité et maintenance",
  icon: ShieldCheck,
  description: "Mode maintenance du site et ouverture des inscriptions.",
  roots: ["security"],
  groups: [
    {
      title: "Mode maintenance",
      description:
        "Quand il est actif, les visiteurs voient la page de maintenance ; les administrateurs gardent l'accès.",
      toggle: { kind: "toggle", path: "security.maintenanceMode", label: "Maintenance active" },
      fields: [
        { kind: "textarea", path: "security.maintenanceMessage", label: "Message affiché aux visiteurs", rows: 3 },
        { kind: "datetime", path: "security.estimatedReopenDate", label: "Réouverture prévue" },
      ],
    },
    {
      title: "Inscriptions",
      description:
        "Une inscription fermée est refusée par le serveur avec le message « Les inscriptions sont momentanément fermées ».",
      fields: [
        { kind: "toggle", path: "security.allowClientRegistrations", label: "Clients" },
        { kind: "toggle", path: "security.allowProRegistrations", label: "Prestataires pros" },
        { kind: "toggle", path: "security.allowFormateurRegistrations", label: "Formateurs" },
        { kind: "toggle", path: "security.allowAmbassadorRegistrations", label: "Ambassadeurs" },
      ],
    },
  ],
};
