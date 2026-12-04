/** Administration (mappers/admin.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login, same } from "./_harness.mjs";

const admin = await jiti.import("@/services/api/mappers/admin.ts");

/* ---------------- Réponses « Rust / Postgres » ---------------- */
const rustUser = {
  id: "u7",
  phone: "+221 77 100 00 07",
  clean_phone: "771000007",
  email: null,
  full_name: "Fatou Diagne",
  role: "ambassador",
  region: "Thiès",
  pro_approved: "false",
  created_at: "2026-11-02T08:00:00Z",
  status: "suspended",
  is_test_account: "1",
  last_login_at: null,
  locked_until: "2026-12-03T10:15:00Z",
  partner_company: null,
  profiles: [
    { profile_type: "vendeur", status: "pending" },
    { type: "FORMATEUR", status: "??" },
  ],
};
const user = admin.toAdminUser(rustUser);
check(
  user.fullName === "Fatou Diagne" && user.cleanPhone === "771000007" && user.role === "AMBASSADOR",
  "compte : snake_case et rôle en minuscules",
);
check(
  user.status === "SUSPENDED" && user.isTestAccount === true && user.proApproved === false,
  "compte : statut, booléens en texte",
);
check(
  user.lastLoginAt === null && user.lockedUntil === "2026-12-03T10:15:00Z" && user.partnerCompany === null,
  "compte : dates / textes null explicites",
);
check(
  same(user.profiles, [
    { type: "VENDEUR", status: "PENDING" },
    { type: "FORMATEUR", status: "PENDING" },
  ]),
  "compte : profils résumés (statut illisible → PENDING)",
);
check(
  admin.toAdminUser({ id: "x", status: "deleted??" }).status === "ACTIVE",
  "compte : statut inconnu → ACTIVE (état par défaut, la validation pro reste proApproved)",
);

const profile = admin.toAdminProfile({
  id: "p1",
  user_id: "u1",
  profile_type: "formateur",
  status: "active",
  display_name: "Aminata Sy",
  company_name: null,
  academy_name: "Sy Academy",
  profession: null,
  bio: null,
  region: "Dakar",
  address: null,
  created_at: "2026-12-01T00:00:00Z",
  full_name: "Aminata Sy",
  email: null,
  phone: "+221 77 100 00 05",
  subscriptions: [
    {
      id: "s1",
      plan_id: "formateur-pro",
      plan_name: "Academy Pro",
      billing_cycle: "MONTHLY",
      price_fcfa: "9900",
      status: "pending_payment",
      features: ["x"],
      created_at: "2026-12-01T00:00:00Z",
    },
  ],
});
check(
  profile.profile_type === "FORMATEUR" &&
    profile.status === "ACTIVE" &&
    profile.full_name === "Aminata Sy" &&
    profile.email === null,
  "profil admin : champs snake_case du contrat",
);
check(
  profile.subscriptions[0].price_fcfa === 9900 && profile.subscriptions[0].status === "PENDING_PAYMENT",
  "profil admin : abonnement (prix NUMERIC → nombre)",
);
check(
  admin.toAdminProfile({ id: "p2", status: "validated??" }).status === "PENDING",
  "profil admin : statut inconnu → PENDING",
);

const ip = admin.toBlockedIp({
  ip_address: "41.82.147.23",
  reason: "6 PIN erronés",
  attempts: "6",
  status: "blocked",
  unlocks_at: null,
  created_at: "2026-12-03T10:00:00Z",
});
check(
  ip.ipAddress === "41.82.147.23" && ip.attempts === 6 && ip.status === "BLOCKED" && ip.unlocksAt === null,
  "IP : snake_case, tentatives en texte, déblocage null",
);
check(
  admin.toBlockedIp({ ip_address: "1.2.3.4", status: "quarantine" }).status === "WARNING",
  "IP : statut inconnu → WARNING (jamais « bloquée » inventé)",
);
const settings = admin.toSecuritySettings({ max_attempts: "5", lock_duration_minutes: "15" });
check(settings.maxAttempts === 5 && settings.lockDurationMinutes === 15, "réglages de sécurité : nombres en texte");

const entry = admin.toAuditEntry({
  id: "AUD-1",
  created_at: "2026-12-03T09:00:00Z",
  actor_id: "u9",
  actor_name: null,
  action: "NEW_ACTION",
  target_id: "u1",
  target_name: "Awa",
});
check(
  entry.at === "2026-12-03T09:00:00Z" &&
    entry.actorId === "u9" &&
    entry.actorName === null &&
    entry.action === "NEW_ACTION" &&
    entry.targetName === "Awa",
  "audit : created_at → at, action ouverte conservée",
);

const enr = admin.toAdminEnrollment({
  id: "ENR-1",
  course_id: "CRS-1",
  course_title: "Cybersécurité",
  trainer_id: null,
  trainer_name: null,
  user_id: "u1",
  student_name: "Awa",
  phone: null,
  amount_fcfa: "60000",
  payment_status: "paye",
  progress_percent: "10",
  created_at: "2026-11-09T00:00:00Z",
});
check(
  enr.amountFCFA === 60000 && enr.progressPercent === 10 && enr.paymentStatus === "PAYE" && enr.trainerId === null,
  "inscription : montant NUMERIC, statut en minuscules",
);
check(
  admin.toAdminEnrollment({ id: "ENR-2", payment_status: "SUCCESS" }).paymentStatus === "EN_ATTENTE",
  "inscription : statut inconnu → EN_ATTENTE (jamais un faux « payé »)",
);

const payout = admin.toAdminTrainerPayout({
  id: "TPO-1",
  trainer_id: "u5",
  trainer_name: null,
  amount_fcfa: "50000",
  method: "orange_money",
  phone: "771000005",
  status: "paid",
  requested_at: "2026-11-13T00:00:00Z",
});
check(
  payout.amountFCFA === 50000 && payout.method === "ORANGE_MONEY" && payout.trainerName === null,
  "retrait : montant NUMERIC, moyen en minuscules",
);
check(payout.status === "EN_ATTENTE", "retrait : statut inconnu → EN_ATTENTE");

const space = admin.toSpaceEntry({
  type: "vendeur",
  label: "Vendeur",
  description: "",
  candidates: [
    {
      user_id: "u3",
      full_name: "Moussa",
      phone: "771000003",
      role: "superuser",
      is_test_account: "true",
      detail: null,
    },
  ],
});
check(
  space.type === "VENDEUR" &&
    space.candidates[0].role === "CLIENT" &&
    space.candidates[0].isTestAccount === true &&
    space.candidates[0].detail === null,
  "espaces : rôle inconnu → CLIENT (le moins privilégié)",
);

const session = admin.toViewAsSession({
  account: { id: "u3", full_name: "Moussa", role: "vendeur" },
  read_only: false,
  impersonated_by: "u9",
  expires_at: "2026-12-03T10:15:00Z",
});
check(
  session.activeProfile === "VENDEUR" && session.readOnly === true && session.impersonatedBy === "u9",
  "Voir comme : espace = rôle du compte si absent, toujours en lecture seule",
);

/* ---------------- Faux serveur : aucune valeur du contrat perdue ---------------- */
await login("771000009", "9999");
const users = (await call("GET", "/api/db/users")).data.users;
keeps(users, users.map(admin.toAdminUser), `comptes (${users.length})`);
const profiles = (await call("GET", "/api/admin/profiles")).data.profiles;
keeps(profiles, profiles.map(admin.toAdminProfile), `profils métier (${profiles.length})`);
const rawSettings = (await call("GET", "/api/admin/security/settings")).data.settings;
keeps(rawSettings, admin.toSecuritySettings(rawSettings), "réglages de sécurité");
const ips = (await call("GET", "/api/admin/security/blocked-ips")).data.blockedIps;
keeps(ips, ips.map(admin.toBlockedIp), `IP surveillées (${ips.length})`);
const entries = (await call("GET", "/api/admin/audit-log")).data.entries;
keeps(entries, entries.map(admin.toAuditEntry), `journal d'audit (${entries.length})`);
const enrollments = (await mockGet("/api/admin/academy/enrollments", { status: "ALL" })).data.enrollments;
keeps(enrollments, enrollments.map(admin.toAdminEnrollment), `inscriptions Academy (${enrollments.length})`);
const payouts = (await mockGet("/api/admin/academy/payouts", { status: "ALL" })).data.payouts;
keeps(payouts, payouts.map(admin.toAdminTrainerPayout), `retraits formateurs (${payouts.length})`);
const spaces = (await call("GET", "/api/admin/spaces")).data.spaces;
keeps(spaces, spaces.map(admin.toSpaceEntry), `espaces (${spaces.length})`);
const viewAs = (
  await call("POST", `/api/admin/view-as/${spaces.find((s) => s.type === "VENDEUR").candidates[0].userId}`)
).data;
keeps(viewAs, admin.toViewAsSession(viewAs), "Voir comme : session de consultation");
check(!("token" in viewAs), "Voir comme (faux serveur) : aucun jeton dans la réponse");
const stopped = (await call("POST", "/api/admin/view-as/stop")).data;
keeps(stopped, admin.toViewAsStop(stopped), "Voir comme terminé : compte admin rendu");
check(stopped.account?.role === "ADMIN" && !("token" in stopped), "Voir comme terminé : compte admin, aucun jeton");

async function mockGet(path, query) {
  const { mockTransport } = await jiti.import("@/services/api/transport/mock/index.ts");
  return mockTransport.request({ method: "GET", path, query });
}
