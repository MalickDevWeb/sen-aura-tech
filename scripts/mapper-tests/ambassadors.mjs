/** Programme Ambassadeurs (mappers/ambassadors.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login, logout, same } from "./_harness.mjs";

const amb = await jiti.import("@/services/api/mappers/ambassadors.ts");

/* ---------------- Réponses « Rust / Postgres » ---------------- */
const app = amb.toAmbassadorApplication({
  id: "SAT-AMB-0012",
  ambassador_code: "SAT-AMB-0012",
  full_name: "Awa Sarr",
  email: "awa@x.sn",
  phone: "+221 77 000 00 12",
  country: "Sénégal",
  city: "Thiès",
  profession: "Commerciale",
  skills: ["Vente", 3],
  contact_domains: ["Écoles"],
  social_networks: { tiktok: "@awa", whatsapp: 771234567, x: null },
  commission_rate_percent: "12",
  tier: "SILVER",
  status: "valide",
  validated_at: "2026-11-20",
  created_at: "2026-11-01T09:00:00Z",
  user_id: "u12",
});
check(
  app.fullName === "Awa Sarr" && app.ambassadorCode === "SAT-AMB-0012" && app.status === "VALIDE",
  "candidature : snake_case, statut en minuscules",
);
check(
  app.commissionRatePercent === 12 && app.validatedAt === "2026-11-20",
  "candidature : taux NUMERIC (texte) → nombre, date de validation",
);
check(
  same(app.skills, ["Vente", "3"]) && same(app.socialNetworks, { tiktok: "@awa", whatsapp: "771234567" }),
  "candidature : listes et réseaux sociaux",
);
check(
  amb.toAmbassadorApplication({ id: "a", status: "approved??" }).status === "EN_ATTENTE",
  "candidature : statut inconnu → EN_ATTENTE (jamais un faux « validé »)",
);

const prospect = amb.toAmbassadorProspect({
  id: "SAT-P-0042",
  ambassador_id: "SAT-AMB-0012",
  ambassador_code: "SAT-AMB-0012",
  company_name: "Boulangerie Ndar",
  contact_name: "Saliou Kane",
  phone: "+221 77 512 33 10",
  estimated_budget_fcfa: "600000.00",
  status: "negociation",
  created_at: "2026-11-15T10:00:00Z",
  email: null,
});
check(
  prospect.estimatedBudgetFCFA === 600000 &&
    prospect.status === "NEGOCIATION" &&
    prospect.companyName === "Boulangerie Ndar",
  "prospect : budget NUMERIC → nombre, étape",
);
check(!("email" in prospect), "prospect : null → champ optionnel absent");
check(
  amb.toAmbassadorProspect({ id: "p", status: "won" }).status === "NOUVEAU",
  "prospect : étape inconnue → NOUVEAU (jamais un faux « signé / payé »)",
);

const commission = amb.toAmbassadorCommission({
  id: "COM-1",
  ambassador_id: "SAT-AMB-0012",
  project_amount_fcfa: "1500000",
  commission_rate_percent: "12",
  commission_amount_fcfa: "180000",
  status: "commission_validee",
  created_at: "2026-11-25T12:00:00Z",
  paid_at: null,
});
check(
  commission.projectAmountFCFA === 1500000 &&
    commission.commissionAmountFCFA === 180000 &&
    commission.commissionRatePercent === 12,
  "commission : montants NUMERIC → nombres",
);
check(
  commission.status === "COMMISSION_VALIDEE" && !("paidAt" in commission),
  "commission : statut, date de paiement absente",
);
check(
  amb.toAmbassadorCommission({ id: "c", status: "paid" }).status === "EN_ATTENTE_PAIEMENT_CLIENT",
  "commission : statut inconnu → EN_ATTENTE_PAIEMENT_CLIENT (jamais « payée »)",
);

const payout = amb.toAmbassadorPayout({
  id: "PAY-1",
  ambassador_id: "SAT-AMB-0012",
  ambassador_name: "Awa Sarr",
  amount_fcfa: "50000",
  payout_method: "WAVE",
  payout_phone: "771234567",
  status: "paye",
  requested_at: 1764763200,
});
check(
  payout.amountFCFA === 50000 && payout.status === "PAYE" && payout.requestedAt === "2025-12-03T12:00:00.000Z",
  "retrait : montant, statut, date epoch (secondes) → ISO",
);
check(
  amb.toAmbassadorPayout({ id: "x", status: "done" }).status === "EN_ATTENTE",
  "retrait : statut inconnu → EN_ATTENTE (jamais « versé »)",
);

const me = amb.toAmbassadorMe({
  application_id: "SAT-AMB-0012",
  ambassador_code: "SAT-AMB-0012",
  full_name: "Awa Sarr",
  photo_url: null,
  tier: null,
  commission_rate_percent: "15",
  validated_at: null,
});
check(
  me.photoUrl === null &&
    me.tier === null &&
    me.commissionRatePercent === 15 &&
    me.validatedAt === null &&
    me.status === "VALIDE",
  "fiche : null explicites, taux en texte",
);
check(amb.toAmbassadorMe({}).commissionRatePercent === null, "fiche : taux absent → null (contrat number | null)");

const card = amb.toAmbassadorPublicCard({
  matricule: "SAT-AMB-0012",
  full_name: "Awa Sarr",
  initials: "AS",
  active: "false",
  status: "suspendu",
  member_since: "2026-11-20",
});
check(
  card.active === false && card.status === "INACTIF" && card.memberSince === "2026-11-20" && card.photoUrl === null,
  "carte publique : statut inconnu → INACTIF, booléen en texte",
);
check(
  amb.toAmbassadorPublicCard({}).active === false,
  "carte publique : active absent → false (jamais une fausse carte valable)",
);

const summary = amb.toAmbassadorCommissionSummary({
  total_earned_fcfa: "180000",
  pending_fcfa: "0",
  paid_fcfa: "50000",
  requested_fcfa: null,
  available_for_withdrawal_fcfa: "130000",
});
check(
  same(summary, {
    totalEarnedFCFA: 180000,
    pendingFCFA: 0,
    paidFCFA: 50000,
    requestedFCFA: 0,
    availableForWithdrawalFCFA: 130000,
  }),
  "solde : NUMERIC → nombres, null → 0",
);

/* ---------------- Faux serveur : aucune valeur du contrat perdue ---------------- */
logout();
const directory = (await call("GET", "/api/ambassadors/directory")).data.ambassadors;
keeps(directory, directory.map(amb.toAmbassadorPublicCard), `annuaire public (${directory.length})`);

await login("771000007", "7777");
const meRaw = (await call("GET", "/api/ambassadors/me")).data.ambassador;
keeps(meRaw, amb.toAmbassadorMe(meRaw), "fiche de l'ambassadeur connecté");
const code = meRaw.ambassadorCode;
const myProspects = (await call("GET", `/api/ambassadors/prospects/${code}`)).data.prospects;
keeps(myProspects, myProspects.map(amb.toAmbassadorProspect), `prospects de l'ambassadeur (${myProspects.length})`);
const mine = (await call("GET", `/api/ambassadors/commissions/${code}`)).data;
keeps(
  mine.commissions,
  mine.commissions.map(amb.toAmbassadorCommission),
  `commissions de l'ambassadeur (${mine.commissions.length})`,
);
keeps(mine.payouts, mine.payouts.map(amb.toAmbassadorPayout), `retraits de l'ambassadeur (${mine.payouts.length})`);
keeps(mine.summary, amb.toAmbassadorCommissionSummary(mine.summary), "solde de l'ambassadeur");
const board = (await call("GET", "/api/ambassadors/leaderboard")).data.leaderboard;
keeps(board, board.map(amb.toAmbassadorLeaderboardRow), `classement (${board.length})`);

await login("771000009", "9999");
const apps = (await call("GET", "/api/ambassadors/applications")).data.applications;
keeps(apps, apps.map(amb.toAmbassadorApplication), `candidatures admin (${apps.length})`);
const sentBack = amb.toAmbassadorApplication({
  id: "a",
  status: "en_attente",
  linkedinUrl: "https://linkedin.com/in/x",
});
check(
  sentBack.status === "EN_ATTENTE" && sentBack.linkedinUrl === "https://linkedin.com/in/x",
  "réponse au complément : candidature EN_ATTENTE lue",
);
const prospects = (await call("GET", "/api/ambassadors/prospects")).data.prospects;
keeps(prospects, prospects.map(amb.toAmbassadorProspect), `prospects admin (${prospects.length})`);
const commissions = (await call("GET", "/api/ambassadors/commissions")).data.commissions;
keeps(commissions, commissions.map(amb.toAmbassadorCommission), `commissions admin (${commissions.length})`);
const payouts = (await call("GET", "/api/ambassadors/payouts")).data.payouts;
keeps(payouts, payouts.map(amb.toAmbassadorPayout), `retraits admin (${payouts.length})`);
const stats = (await call("GET", "/api/ambassadors/stats")).data.stats;
keeps(stats, amb.toAmbassadorStats(stats), "statistiques du réseau");
