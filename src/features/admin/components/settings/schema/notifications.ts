import { Bell } from "lucide-react";
import type { SectionDef } from "../types";

export const notificationsSection: SectionDef = {
  id: "notifications",
  label: "Notifications (Brevo)",
  icon: Bell,
  description: "Configurez qui reçoit les e-mails via Brevo et quels flux déclenchent un envoi.",
  roots: ["notifications"],
  groups: [
    {
      title: "Destinataires (entre qui et qui)",
      description:
        "Définissez les adresses de l'équipe qui reçoivent les alertes et si les clients reçoivent leurs confirmations.",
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
          hint: "Indépendant des alertes Admin ci-dessous : même si vous coupez une alerte Admin, le client continue de recevoir ses confirmations tant que cette option est activée.",
        },
      ],
    },
    {
      title: "Routage par pôle (qui reçoit quoi)",
      description:
        "Optionnel : redirigez les alertes d'un pôle vers un e-mail précis (l'e-mail principal reste utilisé si le champ est vide).",
      fields: [
        {
          kind: "text",
          type: "email",
          path: "notifications.routingEmailCommercial",
          label: "E-mail Commercial (Devis, Commandes, Paiements)",
          placeholder: "ex. commercial@senauratech.com",
        },
        {
          kind: "text",
          type: "email",
          path: "notifications.routingEmailAcademy",
          label: "E-mail Academy & Recrutement (Formations, Certificats, CV)",
          placeholder: "ex. academy@senauratech.com",
        },
        {
          kind: "text",
          type: "email",
          path: "notifications.routingEmailSupport",
          label: "E-mail Support & Missions (Tickets, Interventions)",
          placeholder: "ex. support@senauratech.com",
        },
        {
          kind: "text",
          type: "email",
          path: "notifications.routingEmailPartners",
          label: "E-mail Partenaires & Ambassadeurs",
          placeholder: "ex. partenaires@senauratech.com",
        },
      ],
    },
    {
      title: "Flux commerciaux, devis & achats",
      description: "Activez ou coupez individuellement chaque alerte liée aux ventes et demandes de devis.",
      fields: [
        { kind: "toggle", path: "notifications.notifyAdminOnQuoteRequest", label: "Nouvelle demande de devis client" },
        { kind: "toggle", path: "notifications.notifyAdminOnQuote", label: "Proposition de devis publiée au client" },
        { kind: "toggle", path: "notifications.notifyAdminOnOrder", label: "Nouvelle commande boutique passée" },
        {
          kind: "toggle",
          path: "notifications.notifyAdminOnOrderPaid",
          label: "Paiement de commande confirmé (achat)",
        },
        {
          kind: "toggle",
          path: "notifications.notifyAdminOnPaymentFailed",
          label: "Échec de paiement client (alerte)",
        },
        {
          kind: "toggle",
          path: "notifications.notifyAdminOnPayoutRequest",
          label: "Demande de retrait / reversement ambassadeur",
        },
      ],
    },
    {
      title: "Ambassadeurs, Academy & Comptes",
      description: "Configurez les notifications pour le réseau d'ambassadeurs, les formations et les inscriptions.",
      fields: [
        {
          kind: "toggle",
          path: "notifications.notifyAdminOnAmbassador",
          label: "Ambassadeurs (candidature, validation, commission)",
        },
        {
          kind: "toggle",
          path: "notifications.notifyAdminOnAmbassadorProspect",
          label: "Ambassadeur : nouveau prospect / projet ajouté",
        },
        {
          kind: "toggle",
          path: "notifications.notifyAdminOnAcademyEnrollment",
          label: "Academy : nouvelle inscription / validation",
        },
        {
          kind: "toggle",
          path: "notifications.notifyAdminOnCertificate",
          label: "Academy : obtention / délivrance de certificat",
        },
        {
          kind: "toggle",
          path: "notifications.notifyAdminOnAccountCreated",
          label: "Alerter l'Admin lors d'un nouveau compte créé (le client reçoit toujours son e-mail de bienvenue)",
        },
      ],
    },
    {
      title: "Recrutement, Partenaires & Opérations",
      description: "Alertes opérationnelles pour les candidatures, partenaires, missions et support.",
      fields: [
        { kind: "toggle", path: "notifications.notifyAdminOnCv", label: "Recrutement / nouveau CV déposé" },
        { kind: "toggle", path: "notifications.notifyAdminOnPartner", label: "Partenaires (candidature, projet payé)" },
        { kind: "toggle", path: "notifications.notifyAdminOnSupport", label: "Support (nouveau ticket / message)" },
        {
          kind: "toggle",
          path: "notifications.notifyAdminOnMission",
          label: "Missions & interventions (annulation / suivi)",
        },
        { kind: "toggle", path: "notifications.notifyAdminOnDelegation", label: "Équipe & délégations de droits" },
      ],
    },
  ],
};
