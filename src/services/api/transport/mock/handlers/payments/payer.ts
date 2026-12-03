/** Faux serveur — PAIEMENTS côté payeur : initier, mes paiements, suivi d'un paiement. */
import { supportWhatsAppLink } from "@/services/notifications/contact";
import {
  paymentInitiateSchema,
  type PaymentOperator,
  type PaymentStartDTO,
} from "../../../../contract/domains/payments.schemas";
import { cleanPhone, commit } from "../../db";
import { fail, ok, type MockContext, type MockRoute } from "../../router";
import { check, isAdmin, missingIdempotencyKey, nowIso } from "./http";
import { retryOrigin, syncWithOrigins } from "./origin";
import {
  byNewest,
  effectiveMode,
  findPayment,
  OPERATOR_LABELS,
  paymentsDb,
  toPaymentDto,
  type PaymentsDb,
  type StoredPayment,
} from "./state";

const P = "/api/v1/paiements";
const fcfa = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`;
const OBJECT_LABELS: Record<string, string> = {
  ORDER: "la commande",
  COURSE: "l'inscription",
  INVOICE: "la facture",
  SUBSCRIPTION: "l'abonnement",
  QUOTE: "le devis",
  SERVICE: "la prestation",
};

const samePhone = (a?: string, b?: string) => !!a && !!b && cleanPhone(a) === cleanPhone(b);

/** Le compte (ou le téléphone, pour un invité) a-t-il accès à ce paiement ? */
function canAccess(ctx: MockContext, p: StoredPayment, phone?: string): boolean {
  if (ctx.user && (isAdmin(ctx) || p.payerId === ctx.user.id)) return true;
  if (p.payerId) return false;
  return samePhone(phone || ctx.user?.phone, p.payerPhone);
}

/** Étape suivante selon la configuration de l'opérateur (adaptateur choisi à l'exécution). */
function startFor(d: PaymentsDb, p: StoredPayment, op: PaymentOperator): PaymentStartDTO {
  if (effectiveMode(d, op) === "AUTOMATIQUE") {
    // Démo : la « page de l'opérateur » est simulée par le site (le backend renvoie l'URL Wave / Orange Money).
    return { mode: "redirect", url: `/paiement/simulation?paiement=${encodeURIComponent(p.id)}` };
  }
  const merchant = d.paymentMethods[op].merchantNumber || "";
  const label = OPERATOR_LABELS[op];
  const amount = fcfa(p.amountFCFA);
  const text =
    `Bonjour SEN AURA TECH, je règle ${OBJECT_LABELS[p.purpose] ?? "l'objet"} ${p.objectReference} ` +
    `(${amount}) par ${label} au ${merchant}. Paiement ${p.reference} — ${p.payerName}.`;
  return {
    mode: "manual",
    url: supportWhatsAppLink(text),
    merchantNumber: merchant,
    instructions:
      `Envoyez ${amount} par ${label} au numéro marchand ${merchant} en indiquant la référence ${p.objectReference}, ` +
      "puis transmettez la confirmation sur WhatsApp : SEN AURA TECH valide votre paiement dès réception.",
  };
}

export const payerRoutes: MockRoute[] = [
  {
    method: "POST",
    path: `${P}/paiements`,
    auth: "public",
    handler: (ctx) => {
      const missing = missingIdempotencyKey(ctx);
      if (missing) return missing;
      const v = check(paymentInitiateSchema, ctx.body);
      if ("error" in v) return v.error;
      const d = paymentsDb(ctx.db);
      syncWithOrigins(d);
      const purpose = v.data.purpose === "EXPRESS_ORDER" ? "ORDER" : v.data.purpose;
      const forObject = d.payments.filter((x) => x.purpose === purpose && x.objectReference === v.data.reference);
      const p = forObject.find((x) => x.status !== "ANNULE") ?? forObject[0];
      if (!p) return fail(404, "Aucun paiement en attente pour cette référence.");
      if (!canAccess(ctx, p, v.data.phone)) return fail(403, "Ce paiement ne concerne pas votre compte.");
      if (p.status === "ANNULE") return fail(409, "Ce paiement a été annulé.");
      if (p.status !== "EN_ATTENTE" && p.status !== "ECHOUE")
        return fail(409, "Ce paiement est déjà confirmé : il ne peut plus être modifié.");
      const op = v.data.method;
      if (!d.paymentMethods[op].enabled) return fail(422, "Ce moyen de paiement n'est pas disponible pour le moment.");
      if (p.status === "ECHOUE") {
        p.status = "EN_ATTENTE";
        delete p.failureReason;
        retryOrigin(d, p);
      }
      const next = startFor(d, p, op);
      p.method = op;
      p.updatedAt = nowIso();
      p.initiations.push({ key: ctx.headers["idempotency-key"], method: op, mode: next.mode, at: p.updatedAt });
      commit();
      return ok({ payment: toPaymentDto(p), next }, 201);
    },
  },
  {
    method: "GET",
    path: `${P}/paiements`,
    auth: "user",
    handler: (ctx) => {
      const d = paymentsDb(ctx.db);
      syncWithOrigins(d);
      const payments = d.payments
        .filter((p) => p.payerId === ctx.user!.id)
        .sort(byNewest)
        .map(toPaymentDto);
      return ok({ count: payments.length, payments });
    },
  },
  {
    method: "GET",
    path: `${P}/paiements/:id`,
    auth: "public",
    handler: (ctx) => {
      const phone = ctx.query.get("phone") || undefined;
      if (!ctx.user && !phone) return fail(401, "Session expirée ou absente. Veuillez vous reconnecter.");
      const d = paymentsDb(ctx.db);
      syncWithOrigins(d);
      const p = findPayment(d, ctx.params.id);
      if (!p || !canAccess(ctx, p, phone)) return fail(404, "Paiement introuvable.");
      return ok({ payment: toPaymentDto(p) });
    },
  },
];
