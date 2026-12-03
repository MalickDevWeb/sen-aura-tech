/**
 * Port « Notifier » : envoyer un message à quelqu'un, quel que soit le canal.
 * Les écrans appellent `getNotifier().send(...)` ; l'adaptateur décide comment le message part.
 *
 * Adaptateur actuel (frontend seul) :
 *   - e-mail   → POST /api/email/send (le serveur l'envoie ; en démonstration il est mis en file d'attente) ;
 *   - WhatsApp → lien prérempli à ouvrir par l'utilisateur (« manual ») ;
 *   - SMS      → pas encore disponible.
 * Demain : un adaptateur « serveur » (WhatsApp Business API, SMS) remplace celui-ci sans changer les écrans.
 */
import { notificationsApi } from "@/services/api/endpoints/notifications";
import { whatsappLink } from "./contact";

export type NotificationChannel = "email" | "whatsapp" | "sms";

export interface OutgoingNotification {
  channel: NotificationChannel;
  /** Adresse e-mail ou numéro de téléphone */
  to: string;
  subject?: string;
  body: string;
  /** Référence métier (facture, commande…) pour le suivi */
  reference?: string;
}

export type NotificationResult =
  | { ok: true; mode: "sent" | "queued"; message?: string }
  /** L'utilisateur doit ouvrir le lien (WhatsApp prérempli) pour envoyer lui-même */
  | { ok: true; mode: "manual"; url: string }
  | { ok: false; error: string };

export interface Notifier {
  send(notification: OutgoingNotification): Promise<NotificationResult>;
}

/** Adaptateur par défaut : e-mail par le serveur, WhatsApp par lien prérempli. */
export const linkAndApiNotifier: Notifier = {
  async send(n) {
    switch (n.channel) {
      case "email": {
        const res = await notificationsApi.sendEmail({
          to: n.to,
          subject: n.subject || "SEN AURA TECH",
          body: n.body,
          invoiceNumber: n.reference && /^[A-Za-z0-9-]{3,40}$/.test(n.reference) ? n.reference : undefined,
        });
        if (!res.ok) return { ok: false, error: res.error || "L'e-mail n'a pas pu être envoyé." };
        return { ok: true, mode: res.data?.queued ? "queued" : "sent", message: res.data?.message };
      }
      case "whatsapp":
        return { ok: true, mode: "manual", url: whatsappLink(n.to, n.body) };
      default:
        return { ok: false, error: "L'envoi de SMS n'est pas encore disponible." };
    }
  },
};

let current: Notifier = linkAndApiNotifier;

/** Adaptateur en service (un seul point de changement). */
export const getNotifier = (): Notifier => current;

/** Remplace l'adaptateur (tests, ou futur adaptateur serveur). */
export function setNotifier(notifier: Notifier): void {
  current = notifier;
}
