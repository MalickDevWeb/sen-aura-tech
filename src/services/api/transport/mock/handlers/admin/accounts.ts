/** Comptes : création, rôles, suspension, PIN, suppression (profils métier : ./profiles.ts). */
import {
  adminResetPinSchema,
  adminUserCreateSchema,
  adminUserStatusSchema,
  adminUserUpdateSchema,
  PRO_ROLES,
} from "../../../../contract/domains/admin";
import { audit, cleanPhone, commit, db, hashPin, newId, type MockUser } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { revokeSessions } from "../../session";
import { toAccount } from "../shared";
import { accountDeletionRoutes, ensureDeletedAccountDemo } from "./account-deletion";
import {
  ADMIN,
  activateProfileRow,
  activeAdmins,
  approvePro,
  parse,
  pathId,
  randomPin,
  toAdminUser,
  withSeed,
} from "./shared";

export const accountRoutes: MockRoute[] = [
  /* ---------------- Comptes ---------------- */
  {
    method: "GET",
    path: "/api/db/users",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      ensureDeletedAccountDemo(ctx.db);
      const role = ctx.query.get("role");
      const q = (ctx.query.get("q") || "").trim().toLowerCase().slice(0, 60);
      const digits = q.replace(/\D/g, "");
      const users = ctx.db.users
        .filter((u) => !role || u.role === role)
        .filter(
          (u) =>
            !q ||
            u.fullName.toLowerCase().includes(q) ||
            (u.email || "").toLowerCase().includes(q) ||
            (digits.length >= 3 && u.cleanPhone.includes(digits)),
        )
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((u) => toAdminUser(u, ctx.db));
      return ok({ users });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/users",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(adminUserCreateSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const input = parsed.data;
      const phone = cleanPhone(input.phone);
      if (ctx.db.users.some((u) => u.cleanPhone === phone)) {
        return fail(409, "Ce numéro est déjà associé à un compte.", {
          fieldErrors: { phone: "Ce numéro est déjà associé à un compte." },
        });
      }
      if (input.email && ctx.db.users.some((u) => (u.email || "").toLowerCase() === input.email)) {
        return fail(409, "Cette adresse e-mail est déjà utilisée.", {
          fieldErrors: { email: "Cette adresse e-mail est déjà utilisée." },
        });
      }
      const initialPin = randomPin();
      const user: MockUser = {
        id: newId("USR"),
        phone: input.phone,
        cleanPhone: phone,
        email: input.email || "",
        fullName: input.fullName,
        role: input.role,
        region: input.region || "Dakar",
        pinHash: hashPin(initialPin),
        status: "ACTIVE",
        failedAttempts: 0,
        lockedUntil: null,
        sessionVersion: 0,
        createdAt: new Date().toISOString(),
      };
      ctx.db.users.push(user);
      if (PRO_ROLES.includes(user.role)) approvePro(ctx.db, user, true);
      else if (user.role === "AMBASSADOR") activateProfileRow(ctx.db, user, "AMBASSADOR", true);
      audit(ctx.user!.id, "USER_CREATED_BY_ADMIN", user.id, user.role);
      commit();
      return ok({ user: toAdminUser(user, ctx.db), initialPin }, 201);
    }),
  },
  {
    method: "PUT",
    path: "/api/admin/users/:id",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const id = pathId(ctx, "id");
      // Compte anonymisé : plus modifiable.
      const target = id ? ctx.db.users.find((u) => u.id === id && !u.anonymizedAt) : undefined;
      if (!target) return fail(404, "Compte introuvable.");
      const parsed = parse(adminUserUpdateSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const input = parsed.data;
      const admin = ctx.user!;

      if (input.role && input.role !== target.role) {
        if (target.id === admin.id) return fail(403, "Vous ne pouvez pas modifier le rôle de votre propre compte.");
        if (target.role === "ADMIN" && activeAdmins(ctx.db).length <= 1)
          return fail(403, "Impossible de retirer le dernier administrateur.");
        const previous = target.role;
        target.role = input.role;
        revokeSessions(target); // ses sessions portaient l'ancien rôle : reconnexion obligatoire
        if (PRO_ROLES.includes(input.role)) approvePro(ctx.db, target, true);
        else {
          if (input.role === "AMBASSADOR") activateProfileRow(ctx.db, target, "AMBASSADOR", true);
          target.proStatus = undefined;
          target.proApproved = undefined;
          target.proFreeTrialActive = undefined;
        }
        audit(admin.id, "USER_ROLE_CHANGED", target.id, `${previous} → ${input.role}`);
      }
      if (input.email !== undefined && input.email !== (target.email || undefined)) {
        if (
          input.email &&
          ctx.db.users.some((u) => u.id !== target.id && (u.email || "").toLowerCase() === input.email)
        ) {
          return fail(409, "Cette adresse e-mail est déjà utilisée.", {
            fieldErrors: { email: "Cette adresse e-mail est déjà utilisée." },
          });
        }
        target.email = input.email || "";
      }
      if (input.fullName) target.fullName = input.fullName;
      if (input.region) target.region = input.region;
      if (input.fullName || input.email !== undefined || input.region)
        audit(admin.id, "USER_UPDATED_BY_ADMIN", target.id);
      commit();
      return ok({ user: toAdminUser(target, ctx.db) });
    }),
  },
  // Suppression = anonymisation (./account-deletion.ts)
  ...accountDeletionRoutes,
  {
    method: "PUT",
    path: "/api/admin/users/:phone/status",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const phone = cleanPhone(ctx.params.phone || "");
      const target = phone.length === 9 ? ctx.db.users.find((u) => u.cleanPhone === phone) : undefined;
      if (!target) return fail(404, "Aucun compte pour ce numéro.");
      const parsed = parse(adminUserStatusSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const { status } = parsed.data;
      if (target.id === ctx.user!.id) return fail(403, "Vous ne pouvez pas modifier le statut de votre propre compte.");
      if (status === "SUSPENDED") {
        if (target.role === "ADMIN" && activeAdmins(ctx.db).length <= 1)
          return fail(403, "Impossible de suspendre le dernier administrateur.");
        target.status = "SUSPENDED";
        revokeSessions(target);
      } else {
        target.status = "ACTIVE";
        if (PRO_ROLES.includes(target.role)) {
          if (status === "ACTIVE") approvePro(ctx.db, target, false);
          else {
            target.proApproved = false;
            target.proStatus = "EN_ATTENTE";
          }
        }
      }
      audit(ctx.user!.id, "USER_STATUS_CHANGED", target.id, status);
      commit();
      return ok({ user: toAdminUser(target, ctx.db) });
    }),
  },
  {
    method: "POST",
    path: "/api/admin/users/reset-pin",
    auth: ADMIN,
    handler: withSeed((ctx) => {
      const parsed = parse(adminResetPinSchema, ctx.body);
      if ("error" in parsed) return parsed.error;
      const phone = cleanPhone(parsed.data.phone);
      const target = ctx.db.users.find((u) => u.cleanPhone === phone);
      if (!target)
        return fail(404, "Aucun compte n'est associé à ce numéro.", {
          fieldErrors: { phone: "Aucun compte n'est associé à ce numéro." },
        });
      const newPin = parsed.data.newPin || randomPin();
      target.pinHash = hashPin(newPin);
      revokeSessions(target);
      target.failedAttempts = 0;
      target.lockedUntil = null;
      audit(ctx.user!.id, "PIN_RESET_BY_ADMIN", target.id);
      commit();
      return ok({ account: toAccount(target), newPin });
    }),
  },
];
