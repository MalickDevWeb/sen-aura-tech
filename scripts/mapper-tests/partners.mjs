/** Partenaires (mappers/partners.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login, logout, same } from "./_harness.mjs";

const part = await jiti.import("@/services/api/mappers/partners.ts");

/* ---------------- Réponses « Rust / Postgres » ---------------- */
const partner = part.toPartner({
  id: "PART-007",
  user_id: "u8",
  company_name: "Teranga Digital SARL",
  contact_name: "Mariama Diallo",
  phone: "+221 77 100 00 08",
  email: "m@x.sn",
  sector: "Services numériques",
  city: "Dakar",
  partnership_type: "Revendeur",
  status: "valide",
  validated_at: "2026-10-01T00:00:00Z",
  created_at: "2026-09-20T08:00:00Z",
  motivation: null,
});
check(
  partner.companyName === "Teranga Digital SARL" &&
    partner.partnershipType === "Revendeur" &&
    partner.status === "VALIDE",
  "fiche : snake_case, statut en minuscules",
);
check(
  partner.validatedAt === "2026-10-01T00:00:00Z" && !("motivation" in partner),
  "fiche : date de validation, null → absent",
);
check(
  part.toPartner({ id: "p", status: "active" }).status === "EN_ATTENTE",
  "fiche : statut inconnu → EN_ATTENTE (jamais un faux « validé »)",
);

const card = part.toPartnerPublicCard({
  partner_id: "PART-007",
  company_name: "Teranga Digital SARL",
  active: 1,
  member_since: null,
});
check(
  card.partnerId === "PART-007" && card.active === true && card.memberSince === null,
  "carte publique : booléen 1, null explicite",
);
check(part.toPartnerPublicCard({}).active === false, "carte publique : active absent → false (badge non valable)");

const project = part.toPartnerProject({
  id: "PP-1",
  partner_id: "PART-007",
  title: "Site vitrine",
  client_name: "Hôtel Saly",
  amount_fcfa: "2500000.00",
  commission_fcfa: "250000",
  status: "livre",
  created_at: "2026-11-02",
});
check(
  project.amountFCFA === 2500000 &&
    project.commissionFCFA === 250000 &&
    project.status === "LIVRE" &&
    project.createdAt === "2026-11-02",
  "projet : montants NUMERIC → nombres, statut, date AAAA-MM-JJ",
);
check(
  part.toPartnerProject({ id: "x", status: "paid" }).status === "EN_COURS",
  "projet : statut inconnu → EN_COURS (commission prévisionnelle, jamais « payé »)",
);

const payout = part.toPartnerPayout({
  id: "PPAY-1",
  partner_id: "PART-007",
  amount_fcfa: "75000",
  method: "orange_money",
  phone: "771000008",
  status: "rejete",
  requested_at: "2026-11-30T09:00:00Z",
});
check(
  payout.amountFCFA === 75000 && payout.method === "ORANGE_MONEY" && payout.status === "REJETE",
  "retrait : montant, moyen et statut normalisés",
);
check(
  part.toPartnerPayout({ id: "x", status: "success" }).status === "EN_ATTENTE",
  "retrait : statut inconnu → EN_ATTENTE (jamais « versé »)",
);

const stats = part.toPartnerStats({
  projects_count: "3",
  in_progress_count: 1,
  delivered_count: "1",
  paid_count: "1",
  total_business_fcfa: "4000000",
  earned_commission_fcfa: "250000",
  pending_commission_fcfa: "100000",
  forecast_commission_fcfa: "50000",
  paid_out_fcfa: "0",
  requested_fcfa: null,
  available_fcfa: "250000",
});
check(
  stats.projectsCount === 3 &&
    stats.totalBusinessFCFA === 4000000 &&
    stats.requestedFCFA === 0 &&
    stats.availableFCFA === 250000,
  "statistiques : NUMERIC → nombres, null → 0",
);

/* ---------------- Faux serveur : aucune valeur du contrat perdue ---------------- */
logout();
const pub = (await call("GET", "/api/partners/verify/PART-001")).data.partner;
keeps(pub, part.toPartnerPublicCard(pub), "carte publique vérifiée");

await login("771000008", "8888");
const me = (await call("GET", "/api/partners/me")).data.partner;
keeps(me, part.toPartner(me), "fiche du partenaire connecté");
const projects = (await call("GET", "/api/partners/projects")).data.projects;
keeps(projects, projects.map(part.toPartnerProject), `projets du partenaire (${projects.length})`);
const myStats = (await call("GET", "/api/partners/stats")).data.stats;
keeps(myStats, part.toPartnerStats(myStats), "statistiques du partenaire");
const payouts = (await call("GET", "/api/partners/payouts")).data.payouts;
keeps(payouts, payouts.map(part.toPartnerPayout), `retraits du partenaire (${payouts.length})`);

await login("771000009", "9999");
const partners = (await call("GET", "/api/partners")).data.partners;
keeps(partners, partners.map(part.toPartner), `fiches partenaires admin (${partners.length})`);
const allProjects = (await call("GET", "/api/partners/projects")).data.projects;
keeps(allProjects, allProjects.map(part.toPartnerProject), `projets admin (${allProjects.length})`);
check(same(Object.keys(part.toPartnerStats({})).length, 11), "statistiques : les 11 compteurs toujours présents");
