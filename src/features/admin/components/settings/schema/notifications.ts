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
          hint: "Désactivez si vous souhaitez uniquement recevoir les alertes internes.",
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
        { kind: "toggle", path: "notifications.notifyAdminOnOrderPaid", label: "Paiement de commande confirmé (achat)" },
        { kind: "toggle", path: "notifications.notifyAdminOnPaymentFailed", label: "Échec de paiement client (alerte)" },
        { kind: "toggle", path: "notifications.notifyAdminOnPayoutRequest", label: "Demande de retrait / reversement ambassadeur" },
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
          label: "Nouveau compte créé sur la plateforme (bienvenue)",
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
