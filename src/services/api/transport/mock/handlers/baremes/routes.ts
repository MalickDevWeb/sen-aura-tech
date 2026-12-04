/**
 * Faux serveur — routes des six barèmes datés (contrat : contract/domains/baremes.ts). ADMIN seulement ;
 * le jeton « Voir comme » est refusé avec le message du contrat (« Accès réservé à ce type de compte. »).
 * Même schéma zod que le formulaire → 400 + fieldErrors ; début passé → 422 ; version plus récente → 409.
 */
import {
  baremeAcademySchema,
  baremeCommissionSchema,
  baremeFiscalSchema,
  baremePartenaireSchema,
  baremeReversementSchema,
  SCALE_MESSAGES,
  tarifFormuleSchema,
  type ScaleVersionDTO,
} from "../../../../contract/domains/baremes.schemas";
import { PAYOUT_ORIGINS } from "../../../../contract/domains/payments.schemas";
import { validate, type z } from "@/shared/validation";
import { DELETED_ACCOUNT_NAME } from "@/shared/domain";
import { audit, commit, type MockDbData } from "../../db";
import { fail, ok, type MockContext, type MockResponse, type MockRoute } from "../../router";
import { SUBSCRIPTION_PLANS } from "../../seed/plans";
import { baremesDb, type BaremesDb } from "./state";
import { newestFirst, publishVersion, versionAt } from "./versions";

const FORBIDDEN = "Accès réservé à ce type de compte.";

interface ScaleDef<S extends z.ZodTypeAny, V extends ScaleVersionDTO> {
  path: string;
  schema: S;
  messages: { invalid: string; conflict: string; past: string };
  many: string;
  one: string;
  audit: string;
  /** Versions concernées (toutes, ou celles de la même origine / formule). */
  list: (db: BaremesDb, scope?: string) => V[];
  /** Portée lue dans la requête (GET : paramètre ; POST : corps validé). */
  scopeOf?: (data: z.output<S>) => string;
  queryScope?: string;
  /** Valeurs de la nouvelle version (hors id, dates, auteur). */
  values: (data: z.output<S>) => Omit<V, keyof ScaleVersionDTO>;
  /** Refus propre au barème (ex. formule inconnue → 404). */
  precheck?: (data: z.output<S>) => MockResponse | null;
  /** Champs calculés à la lecture (ex. `current`). */
  view?: (v: V) => object;
}

function routesFor<S extends z.ZodTypeAny, V extends ScaleVersionDTO>(def: ScaleDef<S, V>): MockRoute[] {
  // « Publié par » : nom de l'auteur résolu à la lecture (« Compte supprimé » si son compte a disparu).
  const show = (db: MockDbData) => (v: V) => ({
    ...v,
    publishedByName: db.users.find((u) => u.id === v.publishedBy && !u.anonymizedAt)?.fullName ?? DELETED_ACCOUNT_NAME,
    ...def.view?.(v),
  });
  const admin = (ctx: MockContext) => (ctx.session?.readOnly ? fail(403, FORBIDDEN) : null);
  return [
    {
      method: "GET",
      path: def.path,
      auth: ["ADMIN"],
      handler: (ctx) => {
        const scope = def.queryScope ? ctx.query.get(def.queryScope) || undefined : undefined;
        return ok({ [def.many]: newestFirst(def.list(baremesDb(ctx.db), scope)).map(show(ctx.db)) });
      },
    },
    {
      method: "POST",
      path: def.path,
      auth: ["ADMIN"],
      allowReadOnly: true,
      handler: (ctx) => {
        const denied = admin(ctx);
        if (denied) return denied;
        const res = validate(def.schema, ctx.body);
        if (!res.ok) return fail(400, def.messages.invalid, { fieldErrors: res.errors });
        const refused = def.precheck?.(res.data);
        if (refused) return refused;
        const list = def.list(baremesDb(ctx.db), def.scopeOf?.(res.data));
        const validFrom = (res.data as { validFrom?: string }).validFrom;
        const out = publishVersion<V>(list, def.values(res.data), { validFrom, publishedBy: ctx.user!.id });
        if ("refused" in out) return fail(out.refused === "past" ? 422 : 409, def.messages[out.refused]);
        const all = def.list(baremesDb(ctx.db));
        if (!all.includes(out.version)) all.push(out.version);
        audit(ctx.user!.id, def.audit, out.version.id, def.scopeOf?.(res.data));
        commit();
        return ok({ [def.one]: show(ctx.db)(out.version) }, 201);
      },
    },
  ];
}

const pick = <T extends object, K extends keyof T>(o: T, keys: K[]) =>
  Object.fromEntries(keys.map((k) => [k, o[k]])) as Pick<T, K>;

export const baremesRoutes: MockRoute[] = [
  ...routesFor({
    path: "/api/v1/paiements/admin/baremes-reversement",
    schema: baremeReversementSchema,
    messages: SCALE_MESSAGES.reversement,
    many: "baremes",
    one: "bareme",
    audit: "PAYOUT_RULES_PUBLISHED",
    queryScope: "origin",
    list: (db, origin) =>
      origin && (PAYOUT_ORIGINS as readonly string[]).includes(origin)
        ? db.baremesReversement.filter((b) => b.origin === origin)
        : origin
          ? []
          : db.baremesReversement,
    scopeOf: (d) => d.origin,
    values: (d) => ({ ...pick(d, ["origin", "minimumFCFA", "maximumFCFA"]), singlePending: d.singlePending ?? false }),
  }),
  ...routesFor({
    path: "/api/v1/academy/admin/baremes-academy",
    schema: baremeAcademySchema,
    messages: SCALE_MESSAGES.standard,
    many: "baremes",
    one: "bareme",
    audit: "ACADEMY_SCALE_PUBLISHED",
    list: (db) => db.baremesAcademy,
    values: (d) => pick(d, ["trainerPercent"]),
  }),
  ...routesFor({
    path: "/api/v1/ambassadeurs/admin/baremes-commission",
    schema: baremeCommissionSchema,
    messages: SCALE_MESSAGES.standard,
    many: "baremes",
    one: "bareme",
    audit: "COMMISSION_SCALE_PUBLISHED",
    list: (db) => db.baremesCommission,
    values: (d) => pick(d, ["tiers", "defaultAmbassadorRate"]),
  }),
  ...routesFor({
    path: "/api/v1/partenaires/admin/baremes-partenaire",
    schema: baremePartenaireSchema,
    messages: SCALE_MESSAGES.standard,
    many: "baremes",
    one: "bareme",
    audit: "PARTNER_SCALE_PUBLISHED",
    list: (db) => db.baremesPartenaire,
    values: (d) => pick(d, ["tiers"]),
  }),
  ...routesFor({
    path: "/api/v1/documents/admin/baremes-fiscaux",
    schema: baremeFiscalSchema,
    messages: SCALE_MESSAGES.fiscal,
    many: "baremes",
    one: "bareme",
    audit: "TAX_SCALE_PUBLISHED",
    list: (db) => db.baremesFiscaux,
    values: (d) => ({ ...pick(d, ["vatRate", "eurRateFCFA", "usdRateFCFA"]), createdAt: new Date().toISOString() }),
    view: (b) => ({ current: versionAt([b]) !== null }),
  }),
  ...routesFor({
    path: "/api/v1/abonnements/admin/tarifs-formules",
    schema: tarifFormuleSchema,
    messages: SCALE_MESSAGES.tarif,
    many: "tariffs",
    one: "tariff",
    audit: "PLAN_TARIFF_PUBLISHED",
    queryScope: "planId",
    list: (db, planId) => (planId ? db.tarifsFormules.filter((t) => t.planId === planId) : db.tarifsFormules),
    scopeOf: (d) => d.planId,
    precheck: (d) =>
      SUBSCRIPTION_PLANS.some((p) => p.id === d.planId) ? null : fail(404, SCALE_MESSAGES.tarif.unknownPlan),
    values: (d) => ({
      ...pick(d, ["planId", "priceMonthlyFCFA", "priceYearlyFCFA", "trialDays"]),
      createdAt: new Date().toISOString(),
    }),
  }),
];
