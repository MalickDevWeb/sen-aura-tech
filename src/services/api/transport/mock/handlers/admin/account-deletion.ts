/**
 * Suppression d'un compte = anonymisation (api/contracts/v1/identite.yaml, admin.users.delete ; specs/support.yaml).
 * La ligne du compte reste (anonymizedAt posé) : nom → « Compte supprimé », téléphone, e-mail, région et empreinte du
 * PIN effacés, profils métier retirés, sessions ouvertes révoquées (sessionVersion) et plus aucune connexion. Réaction du support
 * (CompteSupprime) : ses tickets sont anonymisés et clos RESOLU, le texte des messages est conservé.
 */
import { DELETED_ACCOUNT_NAME } from "@/shared/domain";
import type { SupportTicketDTO } from "../../../../contract/domains/quotes";
import { audit, commit, type MockDbData, type MockUser } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { ADMIN, activeAdmins, pathId, withSeed } from "./shared";
import { archiveProfile } from "./profile-archive";
import { revokeSessions } from "../../session";

/** Tickets du demandeur : nom, téléphone et expéditeur effacés, ticket clos (idempotent). */
function anonymizeTickets(db: MockDbData, user: MockUser, at: string): void {
  for (const t of db.tickets as SupportTicketDTO[]) {
    if (t.userId !== user.id || t.anonymizedAt) continue;
    for (const m of t.messages) if (m.sender === user.fullName) m.sender = DELETED_ACCOUNT_NAME;
    t.userName = DELETED_ACCOUNT_NAME;
    delete t.userPhone;
    t.status = "RESOLU";
    t.anonymizedAt = at;
    t.updatedAt = at;
  }
}

/** Anonymise le compte et ce qui lui appartient dans les modules simulés ici (idempotent). */
export function anonymizeAccount(db: MockDbData, user: MockUser): void {
  if (user.anonymizedAt) return;
  const at = new Date().toISOString();
  anonymizeTickets(db, user, at);
  Object.assign(user, {
    fullName: DELETED_ACCOUNT_NAME,
    phone: "",
    cleanPhone: "",
    email: "",
    region: "",
    pinHash: "",
    failedAttempts: 0,
    lockedUntil: null,
    anonymizedAt: at,
  });
  revokeSessions(user);
  // Profils métier archivés (jamais réactivables : le compte ne peut plus rien redemander).
  for (const row of db.profiles.filter((p) => p.user_id === user.id)) archiveProfile(db, row);
}

const DEMO_ID = "usr-demo-compte-supprime";

/**
 * Données de démo (ajoutées une seule fois, sans toucher au jeu commun) : un client qui a supprimé son compte,
 * avec son ticket de support anonymisé, visibles dans « Comptes & rôles » et « Support ».
 */
export function ensureDeletedAccountDemo(db: MockDbData): void {
  if (db.users.some((u) => u.id === DEMO_ID)) return;
  const day = 24 * 60 * 60 * 1000;
  const at = (days: number) => new Date(Date.now() - days * day).toISOString();
  db.users.push({
    id: DEMO_ID,
    phone: "",
    cleanPhone: "",
    email: "",
    fullName: DELETED_ACCOUNT_NAME,
    role: "CLIENT",
    region: "",
    pinHash: "",
    status: "ACTIVE",
    failedAttempts: 0,
    lockedUntil: null,
    sessionVersion: 0,
    createdAt: at(120),
    lastLoginAt: at(15),
    anonymizedAt: at(10),
  });
  const ticket: SupportTicketDTO = {
    id: "TCK-000",
    userId: DEMO_ID,
    userName: DELETED_ACCOUNT_NAME,
    subject: "Remboursement d'une commande annulée",
    category: "Commande",
    pole: "BOUTIQUE",
    priority: "Haute",
    status: "RESOLU",
    messages: [
      {
        sender: DELETED_ACCOUNT_NAME,
        text: "Bonjour, ma commande a été annulée : quand serai-je remboursé ?",
        timestamp: at(14),
      },
      { sender: "Support SEN AURA TECH", text: "Bonjour, le remboursement Wave part sous 48 h.", timestamp: at(13) },
    ],
    createdAt: at(14),
    updatedAt: at(10),
    anonymizedAt: at(10),
  };
  db.tickets.push(ticket);
}

export const accountDeletionRoutes: MockRoute[] = [
  {
    method: "DELETE",
    path: "/api/admin/users/:id",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      const target = id ? ctx.db.users.find((u) => u.id === id) : undefined;
      if (!target) return fail(404, "Compte introuvable.");
      if (target.id === ctx.user!.id) return fail(403, "Vous ne pouvez pas supprimer votre propre compte.");
      if (target.role === "ADMIN" && !target.anonymizedAt && activeAdmins(ctx.db).length <= 1)
        return fail(403, "Impossible de supprimer le dernier administrateur.");
      anonymizeAccount(ctx.db, target);
      // Journal : le rôle seulement (le nom affiché devient « Compte supprimé »).
      audit(ctx.user!.id, "USER_DELETED", target.id, target.role);
      commit();
      return ok();
    }),
  },
];
