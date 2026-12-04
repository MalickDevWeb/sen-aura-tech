/**
 * Authentification : PIN, session, inscription.
 * Contrat : voir `contract/endpoints.ts` (domaine « auth »). Session portée par les cookies httpOnly simulés
 * (../session.ts) : aucune réponse ne contient de jeton.
 */
import { registerReferral } from "./identite-referral";
import { pinUpdateSchema } from "../../../contract/domains/auth.schemas";
import { validate } from "@/shared/validation";
import type { UserRole } from "../../../contract/types";
import { ensureAdminSeed } from "./admin";
import {
  audit,
  cleanPhone,
  commit,
  formatPhone,
  hashPin,
  newId,
  type MockDbData,
  type MockProfileRow,
  type MockUser,
} from "../db";
import { fail, ok, type MockRoute } from "../router";
import { closeAllSessions, currentSession, openSession, revokeSessions } from "../session";
import { isObject, PIN_PATTERN, REGISTRATIONS_CLOSED, registrationsOpen, str, toAccount } from "./shared";

/** Verrouillage après échecs de PIN : réglages du pare-feu (admin → Sécurité & pare-feu, défaut 5 essais / 15 min). */
function lockPolicy(data: MockDbData): { maxAttempts: number; lockMinutes: number } {
  const security = ensureAdminSeed(data).security;
  return { maxAttempts: security.maxAttempts || 5, lockMinutes: security.lockDurationMinutes || 15 };
}
/** Rôles qu'un visiteur peut demander à l'inscription (les pros restent « en attente » de validation). */
const SELF_SERVICE_ROLES: UserRole[] = ["CLIENT", "PROFESSIONAL", "VENDEUR", "FORMATEUR"];
const PRO_ROLES: UserRole[] = ["PROFESSIONAL", "VENDEUR", "FORMATEUR"];

export const authRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/auth/session",
    auth: "public",
    handler: (ctx) => {
      // `sat_consultation` valable d'abord, sinon `sat_session` ; un cookie révoqué ou expiré est effacé.
      const claims = currentSession()?.claims;
      const user = claims ? ctx.db.users.find((u) => u.id === claims.sub) : null;
      if (!claims || !user) return fail(401, "Aucune session active.");
      return ok({
        account: toAccount(user),
        activeProfile: claims.activeProfile || null,
        readOnly: !!claims.readOnly,
        impersonatedBy: claims.impersonatedBy || null,
        expiresAt: new Date(claims.exp * 1000).toISOString(),
      });
    },
  },
  {
    method: "POST",
    path: "/api/auth/logout",
    auth: "public",
    allowReadOnly: true,
    handler: () => {
      closeAllSessions(); // efface sat_session ET sat_consultation
      return ok();
    },
  },
  {
    method: "POST",
    path: "/api/auth/verify-pin",
    auth: "public",
    // Permise pendant une consultation « Voir comme » : la nouvelle session efface sat_consultation (openSession).
    allowReadOnly: true,
    handler: (ctx) => {
      const phone = cleanPhone(str(ctx.body?.phone, 30));
      const pin = str(ctx.body?.pin, 12);
      if (!phone || !pin) return fail(400, "Téléphone et PIN requis.");

      const user = ctx.db.users.find((u) => u.cleanPhone === phone);
      if (!user) return fail(404, "Ce numéro n'a pas encore de compte configuré.");
      if (user.status !== "ACTIVE") return fail(403, "Ce compte est suspendu. Contactez le support SEN AURA TECH.");
      if (user.lockedUntil && user.lockedUntil > Date.now()) {
        const minutesLeft = Math.max(1, Math.ceil((user.lockedUntil - Date.now()) / 60000));
        return fail(
          403,
          `Trop de tentatives. Compte temporairement bloqué, réessayez dans ${minutesLeft} minute${minutesLeft > 1 ? "s" : ""}.`,
        );
      }

      if (user.pinHash !== hashPin(pin)) {
        const policy = lockPolicy(ctx.db);
        user.failedAttempts = (user.failedAttempts || 0) + 1;
        if (user.failedAttempts >= policy.maxAttempts) {
          user.lockedUntil = Date.now() + policy.lockMinutes * 60 * 1000;
          user.failedAttempts = 0;
          commit();
          return fail(
            403,
            `Trop de tentatives. Compte temporairement bloqué, réessayez dans ${policy.lockMinutes} minutes.`,
          );
        }
        commit();
        return fail(401, "Code PIN incorrect.");
      }

      user.failedAttempts = 0;
      user.lockedUntil = null;
      user.lastLoginAt = new Date().toISOString();
      openSession(user);
      commit();
      return ok({ account: toAccount(user) });
    },
  },
  {
    method: "POST",
    path: "/api/auth/update-pin",
    auth: "user",
    handler: (ctx) => {
      // Même schéma que le formulaire (contract/domains/auth.schemas) → 400 + fieldErrors.
      const checked = validate(pinUpdateSchema, {
        currentPin: str(ctx.body?.currentPin, 12),
        newPin: str(ctx.body?.newPin, 12),
      });
      if (!checked.ok)
        return fail(400, Object.values(checked.errors)[0] || "Code PIN invalide.", { fieldErrors: checked.errors });
      const { currentPin, newPin } = checked.data;
      const user = ctx.user!;
      if (user.pinHash !== hashPin(currentPin)) return fail(401, "L'ancien code PIN est incorrect.");
      user.pinHash = hashPin(newPin);
      // Toutes les sessions du compte sont fermées ; celle de cet appareil est réémise (même profil actif).
      revokeSessions(user);
      openSession(user, ctx.session?.activeProfile);
      audit(user.id, "PIN_UPDATED", user.id);
      commit();
      return ok({ message: "Code PIN mis à jour avec succès." });
    },
  },
  {
    method: "POST",
    path: "/api/auth/check-uniqueness",
    auth: "public",
    handler: (ctx) => {
      const phone = cleanPhone(str(ctx.body?.phone, 30));
      const email = str(ctx.body?.email).toLowerCase();
      const isPhoneTaken = !!phone && ctx.db.users.some((u) => u.cleanPhone === phone);
      const isEmailTaken = !!email && ctx.db.users.some((u) => !!u.email && u.email.toLowerCase() === email);
      return ok({ available: !isPhoneTaken && !isEmailTaken, isPhoneTaken, isEmailTaken });
    },
  },
  {
    /**
     * Inscription (visiteur : téléphone + PIN) ou mise à jour d'un compte
     * (utilisateur connecté : son propre compte ; admin : n'importe quel compte).
     */
    method: "POST",
    path: "/api/db/users/sync",
    auth: "public",
    handler: (ctx) => {
      const input = isObject(ctx.body?.user) ? ctx.body.user : ctx.body;
      if (!isObject(input)) return fail(400, "Données utilisateur manquantes.");
      const pin = str(ctx.body?.pin, 12);
      const caller = ctx.user;
      const callerIsAdmin = ctx.session?.role === "ADMIN";
      const phone = cleanPhone(str(input.phone, 30));
      const now = new Date().toISOString();

      // --- Inscription par un visiteur ---
      if (!caller) {
        if (phone.length !== 9 || !PIN_PATTERN.test(pin)) {
          return fail(401, "Numéro valide et PIN (4 à 6 chiffres) requis pour créer un compte.");
        }
        if (ctx.db.users.some((u) => u.cleanPhone === phone)) {
          return fail(409, "Ce numéro de téléphone est déjà associé à un compte existant.");
        }
        const email = str(input.email).toLowerCase();
        if (email && ctx.db.users.some((u) => !!u.email && u.email.toLowerCase() === email)) {
          return fail(409, "Cette adresse email est déjà enregistrée sur un autre compte.");
        }
        const fullName = str(input.fullName);
        if (!fullName) return fail(400, "Le nom et prénom sont obligatoires.");
        const requested = input.role as UserRole;
        const role: UserRole = SELF_SERVICE_ROLES.includes(requested) ? requested : "CLIENT";
        const isPro = PRO_ROLES.includes(role);
        if (!registrationsOpen(ctx.db, role === "FORMATEUR" ? "FORMATEUR" : isPro ? "PRO" : "CLIENT"))
          return fail(403, REGISTRATIONS_CLOSED);
        const user: MockUser = {
          id: newId("USR"),
          phone: formatPhone(phone),
          cleanPhone: phone,
          email,
          fullName,
          role,
          region: str(input.region, 100) || "Dakar",
          pinHash: hashPin(pin),
          status: "ACTIVE",
          proStatus: isPro ? "EN_ATTENTE" : undefined,
          proApproved: isPro ? false : undefined,
          failedAttempts: 0,
          lockedUntil: null,
          sessionVersion: 0,
          createdAt: now,
          lastLoginAt: now,
        };
        ctx.db.users.push(user);
        if (isPro) ctx.db.profiles.push(pendingProfileFor(user, role as MockProfileRow["profile_type"], now));
        audit(user.id, "USER_REGISTERED", user.id, role);
        const referral = registerReferral(ctx.db, ctx.body?.referrerCode, user);
        openSession(user);
        commit();
        return ok({ user: toAccount(user), account: toAccount(user), ...referral }, 201);
      }

      // --- Mise à jour d'un compte existant ---
      const target =
        ctx.db.users.find((u) => u.id === input.id) ||
        (phone ? ctx.db.users.find((u) => u.cleanPhone === phone) : undefined);
      if (!target) {
        if (!callerIsAdmin) return fail(404, "Compte introuvable.");
        // Création par l'admin
        if (phone.length !== 9 || !PIN_PATTERN.test(pin))
          return fail(400, "Numéro valide et PIN requis pour créer un compte.");
        const created: MockUser = {
          id: str(input.id, 100) || newId("USR"),
          phone: formatPhone(phone),
          cleanPhone: phone,
          email: str(input.email).toLowerCase(),
          fullName: str(input.fullName) || formatPhone(phone),
          role: (input.role as UserRole) || "CLIENT",
          region: str(input.region, 100) || "Dakar",
          pinHash: hashPin(pin),
          status: "ACTIVE",
          proStatus: input.proStatus,
          proApproved: input.proApproved,
          failedAttempts: 0,
          lockedUntil: null,
          sessionVersion: 0,
          createdAt: now,
        };
        ctx.db.users.push(created);
        audit(caller.id, "USER_CREATED_BY_ADMIN", created.id);
        commit();
        return ok({ user: toAccount(created) }, 201);
      }
      if (!callerIsAdmin && target.id !== caller.id)
        return fail(403, "Vous ne pouvez modifier que votre propre compte.");

      if (str(input.fullName)) target.fullName = str(input.fullName);
      if (str(input.email)) target.email = str(input.email).toLowerCase();
      if (str(input.region, 100)) target.region = str(input.region, 100);
      if (callerIsAdmin) {
        const roleChanged = !!input.role && input.role !== target.role;
        if (input.role) target.role = input.role as UserRole;
        if (input.proStatus !== undefined) target.proStatus = input.proStatus;
        if (input.proApproved !== undefined) target.proApproved = !!input.proApproved;
        if (PIN_PATTERN.test(pin)) target.pinHash = hashPin(pin);
        // Rôle changé ou PIN réinitialisé par l'admin : les sessions ouvertes du compte sont fermées.
        if (roleChanged || PIN_PATTERN.test(pin)) revokeSessions(target);
        audit(caller.id, "USER_UPDATED_BY_ADMIN", target.id);
      }
      commit();
      return ok({ user: toAccount(target) });
    },
  },
];

function pendingProfileFor(user: MockUser, type: MockProfileRow["profile_type"], now: string): MockProfileRow {
  const id = `profile-${user.id}-${type}`;
  return {
    id,
    user_id: user.id,
    profile_type: type,
    status: "PENDING",
    display_name: user.fullName,
    company_name: type === "VENDEUR" ? `Boutique ${user.fullName}` : null,
    academy_name: type === "FORMATEUR" ? `Academy ${user.fullName}` : null,
    profession: null,
    bio: null,
    region: user.region,
    address: null,
    created_at: now,
    subscriptions: [
      {
        id: newId("SUB"),
        user_profile_id: id,
        plan_id: "pending",
        plan_name: "En attente de validation",
        billing_cycle: "MONTHLY",
        price_fcfa: 0,
        status: "PENDING_PAYMENT",
        features: [],
        created_at: now,
      },
    ],
  };
}
