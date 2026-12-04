/** Barèmes datés (mappers/baremes.ts) : réponse type Rust/Postgres et réponses du faux serveur ; tickets et comptes anonymisés. */
import { call, check, jiti, keeps, login } from "./_harness.mjs";

const m = await jiti.import("@/services/api/mappers/baremes.ts");

const rust = { id: "b1", valid_from: "2026-01-01T00:00:00Z", valid_to: null, published_by: "u1" };
const payout = m.toBaremeReversement({
  ...rust,
  origin: "academy",
  minimum_fcfa: "5000",
  maximum_fcfa: 5000000,
  single_pending: "true",
});
check(
  payout.origin === "ACADEMY" &&
    payout.minimumFCFA === 5000 &&
    payout.singlePending === true &&
    payout.validTo === undefined,
  "retraits : snake_case, casse, NUMERIC en texte, validTo null → absent",
);
check(
  m.toBaremeReversement({ origin: "BANQUE" }).origin === "PRESTATIONS",
  "retraits : origine inconnue → valeur connue",
);
check(m.toBaremeAcademy({ ...rust, trainer_percent: "70" }).trainerPercent === 70, "academy : part formateur lue");
const amb = m.toBaremeCommission({
  ...rust,
  tiers: [{ min_fcfa: "0", rate_percent: "10" }, null],
  default_ambassador_rate: 12,
});
check(
  amb.tiers.length === 1 && amb.tiers[0].ratePercent === 10 && amb.defaultAmbassadorRate === 12,
  "commissions : tranches lues, éléments illisibles écartés",
);
check(m.toBaremePartenaire({ ...rust, tiers: "x" }).tiers.length === 0, "partenaires : tranches illisibles → []");
const fis = m.toBaremeFiscal({
  ...rust,
  vat_rate: "18",
  eur_rate_fcfa: "655.957",
  usd_rate_fcfa: 600,
  current: 1,
  created_at: "2025-12-20",
});
check(
  fis.eurRateFCFA === 655.957 && fis.current === true && fis.createdAt === "2025-12-20",
  "fiscal : taux décimal et « current »",
);
const tar = m.toTarifFormule({
  ...rust,
  plan_id: "pro_business",
  price_monthly_fcfa: "25000",
  price_yearly_fcfa: "250000",
  trial_days: "30",
});
check(
  tar.planId === "pro_business" && tar.priceYearlyFCFA === 250000 && tar.trialDays === 30,
  "tarif : prix et essai lus",
);

await login("771000009", "9999");
for (const [path, key, fn] of [
  ["/api/v1/paiements/admin/baremes-reversement", "baremes", m.toBaremeReversement],
  ["/api/v1/academy/admin/baremes-academy", "baremes", m.toBaremeAcademy],
  ["/api/v1/ambassadeurs/admin/baremes-commission", "baremes", m.toBaremeCommission],
  ["/api/v1/partenaires/admin/baremes-partenaire", "baremes", m.toBaremePartenaire],
  ["/api/v1/documents/admin/baremes-fiscaux", "baremes", m.toBaremeFiscal],
  ["/api/v1/abonnements/admin/tarifs-formules", "tariffs", m.toTarifFormule],
]) {
  const r = await call("GET", path);
  const first = r.data?.[key]?.[0];
  check(!!first, `${path.split("/").pop()} : historique du faux serveur`, r.error);
  if (first) keeps(first, fn(first), `${path.split("/").pop()} (faux serveur)`);
}

// Ticket et compte anonymisés : la date d'anonymisation est conservée.
const ws = await jiti.import("@/services/api/mappers/workspace.ts");
const admin = await jiti.import("@/services/api/mappers/admin.ts");
check(
  ws.toSupportTicket({ id: "TCK-1", anonymized_at: "2026-11-20T10:00:00Z" }).anonymizedAt === "2026-11-20T10:00:00Z",
  "ticket : anonymized_at lu",
);
check(
  admin.toAdminUser({ id: "u", anonymized_at: null }).anonymizedAt === undefined,
  "compte : anonymized_at null → absent",
);
const tickets = (await call("GET", "/api/tickets")).data?.tickets ?? [];
const anon = tickets.find((t) => t.anonymizedAt);
check(!!anon, "ticket anonymisé du faux serveur");
if (anon) keeps(anon, ws.toSupportTicket(anon), "ticket anonymisé (faux serveur)");
const users = (await call("GET", "/api/db/users")).data?.users ?? [];
const gone = users.find((u) => u.anonymizedAt);
if (gone) keeps(gone, admin.toAdminUser(gone), "compte anonymisé (faux serveur)");
