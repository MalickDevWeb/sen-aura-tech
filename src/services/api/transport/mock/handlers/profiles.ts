/**
 * Profils métier d'un utilisateur (multi-profils) : liste, demande d'activation, bascule.
 * Chaque utilisateur ne voit et ne bascule que SES profils.
 */
import type { ProfileType, UserRole } from "../../../contract/types";
import { audit, commit, newId, type MockProfileRow } from "../db";
import { fail, ok, type MockRoute } from "../router";
import { signMockToken } from "../session";
import { isObject, REGISTRATIONS_CLOSED, registrationsOpen, str } from "./shared";

const PROFILE_TYPES: MockProfileRow["profile_type"][] = ["VENDEUR", "PROFESSIONAL", "FORMATEUR", "AMBASSADOR"];

export const profileRoutes: MockRoute[] = [
  {
    method: "GET",
    path: "/api/profiles",
    auth: "user",
    handler: (ctx) => ok({ profiles: ctx.db.profiles.filter((p) => p.user_id === ctx.user!.id) }),
  },
  {
    method: "POST",
    path: "/api/profiles",
    auth: "user",
    handler: (ctx) => {
      const profile = ctx.body?.profile;
      const subscription = ctx.body?.subscription;
      if (!isObject(profile) || !isObject(subscription)) return fail(400, "Profil et abonnement requis.");
      const type = profile.profileType as MockProfileRow["profile_type"];
      if ((["CLIENT", "ADMIN"] as string[]).includes(type))
        return fail(400, "Ce profil ne nécessite pas d'abonnement.");
      if (!PROFILE_TYPES.includes(type)) return fail(400, "Type de profil invalide.");
      if (!str(subscription.planId, 100) || !str(subscription.planName))
        return fail(400, "Formule d'abonnement invalide.");
      if (!registrationsOpen(ctx.db, type === "FORMATEUR" ? "FORMATEUR" : type === "AMBASSADOR" ? "AMBASSADOR" : "PRO"))
        return fail(403, REGISTRATIONS_CLOSED);

      const userId = ctx.user!.id;
      const now = new Date().toISOString();
      let row = ctx.db.profiles.find((p) => p.user_id === userId && p.profile_type === type);
      if (!row) {
        row = {
          id: `profile-${userId}-${type}`,
          user_id: userId,
          profile_type: type,
          status: "PENDING",
          display_name: null,
          company_name: null,
          academy_name: null,
          profession: null,
          bio: null,
          region: null,
          address: null,
          created_at: now,
          subscriptions: [],
        };
        ctx.db.profiles.push(row);
      }
      row.display_name = str(profile.displayName) || row.display_name || ctx.user!.fullName;
      row.company_name = str(profile.companyOrBoutiqueName) || row.company_name;
      row.academy_name = str(profile.academyName) || row.academy_name;
      row.profession = str(profile.professionOrCategory) || row.profession;
      row.bio = str(profile.bioOrDescription, 5000) || row.bio;
      row.region = str(profile.region, 100) || row.region;
      row.address = str(profile.address, 500) || row.address;

      // Le paiement n'est jamais simulé « payé » : la demande attend la validation de l'admin.
      const sub = {
        id: newId("SUB"),
        user_profile_id: row.id,
        plan_id: str(subscription.planId, 100),
        plan_name: str(subscription.planName),
        billing_cycle: str(subscription.billingCycle, 30) || "MONTHLY",
        price_fcfa: Math.max(0, Number(subscription.priceFCFA) || 0),
        payment_method: str(subscription.paymentMethod, 50) || undefined,
        status: "PENDING_PAYMENT" as const,
        trial_ends_at: str(subscription.trialEndsAt, 40) || null,
        expires_at: str(subscription.expiresAt, 40) || null,
        features: Array.isArray(subscription.features)
          ? subscription.features.map((f: unknown) => str(f)).filter(Boolean)
          : [],
        created_at: now,
      };
      row.subscriptions.unshift(sub);
      audit(userId, "PROFILE_REQUESTED", row.id, type);
      commit();
      return ok({ profile: row, subscription: sub }, 201);
    },
  },
  {
    method: "POST",
    path: "/api/profiles/:id/switch",
    auth: "user",
    handler: (ctx) => {
      const user = ctx.user!;
      // Profils de base, sans ligne de profil : CLIENT pour tous, et le rôle principal du compte
      // (ADMIN, AMBASSADOR, ou rôle pro déjà validé par l'admin).
      const base = ctx.params.id;
      const baseAllowed =
        base === "CLIENT" ||
        (base === user.role && (!["PROFESSIONAL", "VENDEUR", "FORMATEUR"].includes(base) || !!user.proApproved));
      if (baseAllowed) {
        const token = signMockToken({
          sub: user.id,
          role: base as UserRole,
          activeProfile: base as ProfileType,
          phone: user.phone,
        });
        ctx.setSessionCookie(token);
        return ok({ activeProfile: base, profile: null, token });
      }
      const row = ctx.db.profiles.find((p) => p.id === ctx.params.id && p.user_id === user.id);
      const activeSub = row?.subscriptions.find((s) => s.status === "ACTIVE" || s.status === "TRIAL");
      if (!row || row.status !== "ACTIVE" || !activeSub) {
        return fail(403, "Ce profil n'est pas actif ou son abonnement n'est pas valide.");
      }
      const token = signMockToken({
        sub: user.id,
        role: row.profile_type as UserRole,
        activeProfile: row.profile_type as ProfileType,
        phone: user.phone,
      });
      ctx.setSessionCookie(token);
      return ok({ activeProfile: row.profile_type, profile: row, token });
    },
  },
];
