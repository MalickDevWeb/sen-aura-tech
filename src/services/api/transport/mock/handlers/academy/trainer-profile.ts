/** Academy, formateur : profil et honoraires. */
import { checkTrainerPayout } from "@/domains/academy";
import type { TrainerPayoutDTO } from "../../../../contract/domains/academy";
import { payoutRequestSchema, trainerProfileSchema } from "../../../../contract/domains/academy.schemas";
import { audit, commit, newId } from "../../db";
import { fail, ok, type MockRoute } from "../../router";
import { minWithdrawal, overMaxWithdrawal } from "../shared";
import { walletBusy } from "../payments/reversement-origins";
import { type AcademyDb, courses, earningsFor, invalid, parse, profileDTO, trainerProfileRow } from "./shared";

export const trainerProfileRoutes: MockRoute[] = [
  /* ---------------- Formateur : profil & honoraires ---------------- */
  {
    method: "GET",
    path: "/api/trainer/profile",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const profile = profileDTO(ctx);
      return profile ? ok({ profile }) : fail(404, "Aucun profil formateur pour ce compte.");
    },
  },
  {
    method: "PUT",
    path: "/api/trainer/profile",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const row = trainerProfileRow(ctx.db, ctx.user!.id);
      if (!row) return fail(404, "Aucun profil formateur pour ce compte.");
      const v = parse(trainerProfileSchema, ctx.body);
      if ("error" in v) return v.error;
      const p = v.data;
      row.display_name = p.displayName;
      if (p.academyName !== undefined) row.academy_name = p.academyName || null;
      row.profession = p.domain;
      if (p.bio !== undefined) row.bio = p.bio || null;
      row.region = p.region;
      const r = row as typeof row & { data?: Record<string, unknown> };
      r.data = {
        ...(r.data || {}),
        ...(p.whatsapp !== undefined ? { whatsapp: p.whatsapp } : {}),
        ...(p.hourlyRateFCFA !== undefined ? { hourlyRateFCFA: p.hourlyRateFCFA } : {}),
        ...(p.certifications !== undefined ? { certifications: p.certifications } : {}),
        ...(p.available !== undefined ? { available: p.available } : {}),
        ...(p.avatar !== undefined ? { avatar: p.avatar } : {}),
      };
      // Le nom affiché est repris sur les fiches de SES formations.
      for (const c of courses(ctx).filter((x) => x.ownerId === ctx.user!.id)) {
        c.instructorName = p.displayName;
        c.instructor = p.displayName;
        if (p.avatar !== undefined) c.instructorAvatar = p.avatar;
      }
      audit(ctx.user!.id, "TRAINER_PROFILE_UPDATED", row.id);
      commit();
      return ok({ profile: profileDTO(ctx) });
    },
  },
  {
    method: "GET",
    path: "/api/trainer/earnings",
    auth: ["FORMATEUR"],
    handler: (ctx) => ok({ earnings: earningsFor(ctx, ctx.user!.id) }),
  },
  {
    method: "POST",
    path: "/api/trainer/payouts/request",
    auth: ["FORMATEUR"],
    handler: (ctx) => {
      const v = parse(payoutRequestSchema, ctx.body);
      if ("error" in v) return v.error;
      // Deux opérations simultanées sur le même journal des honoraires : la seconde est refusée.
      if (walletBusy(ctx.db, "ACADEMY", ctx.user!.id))
        return fail(409, "Une autre opération est en cours sur votre solde. Réessayez.");
      const { balanceFCFA } = earningsFor(ctx, ctx.user!.id);
      const refusedPayout =
        overMaxWithdrawal(ctx.db, "ACADEMY", v.data.amountFCFA) ??
        checkTrainerPayout(v.data.amountFCFA, balanceFCFA, minWithdrawal(ctx.db, "ACADEMY"));
      if (refusedPayout) {
        return invalid({
          amountFCFA:
            v.data.amountFCFA > balanceFCFA
              ? `Montant supérieur au solde disponible (${balanceFCFA.toLocaleString("fr-FR")} FCFA).`
              : refusedPayout,
        });
      }
      const d = ctx.db as AcademyDb;
      const payout: TrainerPayoutDTO = {
        id: newId("TPO"),
        trainerId: ctx.user!.id,
        amountFCFA: v.data.amountFCFA,
        method: v.data.method,
        phone: v.data.phone,
        status: "EN_ATTENTE",
        requestedAt: new Date().toISOString(),
      };
      d.trainerPayouts = [payout, ...(d.trainerPayouts || [])];
      audit(ctx.user!.id, "TRAINER_PAYOUT_REQUESTED", payout.id, String(payout.amountFCFA));
      commit();
      return ok({ payout }, 201);
    },
  },
];
