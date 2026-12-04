/** Compte, session, profils métier (mappers/account.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login, logout, same } from "./_harness.mjs";

const account = await jiti.import("@/services/api/mappers/account.ts");

/* ---------------- Réponse « Rust / Postgres » ---------------- */
const rustAccount = {
  id: 42,
  phone: "+221 77 100 00 02",
  clean_phone: "771000002",
  email: null,
  full_name: "Moussa Diop",
  role: "professional",
  region: "Dakar",
  pro_status: "actif_abonne",
  pro_approved: "true",
  trial_expires_at: null,
  created_at: 1764756000,
};
const acc = account.toAccount(rustAccount);
check(
  acc.id === "42" && acc.cleanPhone === "771000002" && acc.fullName === "Moussa Diop",
  "compte : snake_case et identifiant numérique → texte",
);
check(
  acc.role === "PROFESSIONAL" && acc.proStatus === "ACTIF_ABONNE" && acc.proApproved === true,
  "compte : casse des valeurs fermées corrigée, booléen en texte",
);
check(
  !("email" in acc) && acc.createdAt === new Date(1764756000 * 1000).toISOString(),
  "compte : null → champ absent, date epoch → ISO",
);
const odd = account.toAccount({ id: "u9", role: "SUPERADMIN", pro_status: "VIP" });
check(
  odd.role === "CLIENT" && odd.proStatus === undefined,
  "rôle inconnu → CLIENT (le moins de droits), statut pro inconnu → absent (« en attente »)",
);

const rustRow = {
  id: "profile-u1-VENDEUR",
  user_id: "u1",
  profile_type: "vendeur",
  status: "active",
  display_name: "Fatou Sall",
  company_name: null,
  academy_name: null,
  profession: null,
  bio: null,
  region: null,
  address: null,
  created_at: "2026-09-01T08:00:00Z",
  subscriptions: [
    {
      id: "SUB-1",
      plan_id: "vendeur-pro",
      plan_name: "Boutique Pro",
      billing_cycle: "monthly",
      price_fcfa: "14900",
      status: "trial",
      trial_ends_at: null,
      features: ["Boutique"],
      created_at: "2026-09-01T08:00:00Z",
    },
  ],
};
const row = account.toProfileRow(rustRow);
check(
  row.profile_type === "VENDEUR" && row.status === "ACTIVE" && row.subscriptions[0].status === "TRIAL",
  "ligne de profil : valeurs fermées en minuscules corrigées",
);
check(
  row.subscriptions[0].price_fcfa === 14900 && row.company_name === null && row.display_name === "Fatou Sall",
  "ligne de profil : NUMERIC (texte) → nombre, null conservé",
);
const ui = account.toUserProfile(rustRow, { fullName: "Compte", region: "Thiès" });
check(
  ui.active === true &&
    ui.subscription.priceFCFA === 14900 &&
    ui.subscription.billingCycle === "MONTHLY" &&
    ui.region === "Thiès",
  "toUserProfile : ligne brute mappée d'abord (prix, cycle, région par défaut)",
);
const camelRow = account.toProfileRow({
  id: "p2",
  userId: "u2",
  profileType: "FORMATEUR",
  status: "PENDING",
  academyName: "Sy Academy",
  createdAt: "2026-10-01",
});
check(
  camelRow.profile_type === "FORMATEUR" && camelRow.academy_name === "Sy Academy" && camelRow.user_id === "u2",
  "ligne de profil écrite en camelCase acceptée",
);

const weird = account.toProfileRow({
  ...rustRow,
  status: "VALIDATED",
  subscriptions: [{ ...rustRow.subscriptions[0], status: "PAID" }],
});
check(
  weird.status === "PENDING" && weird.subscriptions[0].status === "PENDING_PAYMENT",
  "statut de profil / d'abonnement inconnu → PENDING / PENDING_PAYMENT",
);
check(
  account.toUserProfile(weird, { fullName: "", region: "" }).active === false,
  "statut inconnu : profil jamais affiché actif",
);
const listed = account.toProfileList({ profiles: [rustRow, { ...rustRow, id: "x", profile_type: "PARTENAIRE" }] });
check(
  listed.profiles.length === 1 && listed.profiles[0].id === "profile-u1-VENDEUR",
  "liste : ligne d'un type de profil inconnu écartée (n'écrase pas un vrai profil)",
);

/* ---------------- Session « httpOnly pur » : aucun jeton, « Voir comme » conservé ---------------- */
const viewAs = account.toSession({
  account: rustAccount,
  token: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1MSJ9.c2lnbg", // un ancien serveur qui en renverrait un : ignoré
  active_profile: "vendeur",
  read_only: true,
  impersonated_by: "USR-ADMIN-1",
  expires_at: "2026-12-03T12:00:00Z",
});
check(!("token" in viewAs), "session : aucun jeton conservé (même si le serveur en renvoyait un)");
check(
  viewAs.readOnly === true &&
    viewAs.impersonatedBy === "USR-ADMIN-1" &&
    viewAs.activeProfile === "VENDEUR" &&
    viewAs.expiresAt === "2026-12-03T12:00:00Z",
  "« Voir comme » : readOnly / impersonatedBy / expiresAt conservés à l'identique",
  JSON.stringify(viewAs),
);
const normal = account.toSession({
  account: rustAccount,
  activeProfile: null,
  readOnly: false,
  impersonatedBy: null,
  expiresAt: "2026-12-10T12:00:00Z",
});
check(
  normal.readOnly === false && normal.impersonatedBy === null && normal.activeProfile === null,
  "session normale : readOnly false et impersonatedBy null conservés",
);
const bare = account.toSession({ account: rustAccount, activeProfile: "ROOT" });
check(bare.activeProfile === null, "profil actif inconnu → null (espace du rôle principal)");
check(
  bare.readOnly === false && bare.impersonatedBy === null,
  "readOnly / impersonatedBy absents → session normale (jamais lecture seule inventée)",
);

/* ---------------- Faux serveur : aucune valeur du contrat perdue ---------------- */
for (const [phone, pin, label] of [
  ["771000002", "2222", "pro"],
  ["771000003", "3333", "vendeur"],
  ["771000005", "5555", "formateur"],
  ["771000007", "7777", "ambassadeur"],
]) {
  await login(phone, pin);
  const session = (await call("GET", "/api/auth/session")).data;
  keeps(session, account.toSession(session), `session ${label}`);
  const profiles = (await call("GET", "/api/profiles")).data.profiles;
  keeps(profiles, profiles.map(account.toProfileRow), `profils du ${label} (${profiles.length})`);
  check(
    same(account.toProfileList({ profiles }).profiles, profiles.map(account.toProfileRow)),
    `profils du ${label} : aucune ligne écartée`,
  );
}
await login("771000009", "9999");
const started = await call("POST", "/api/admin/view-as/usr-test-vendeur-1");
check(started.ok, "faux serveur : « Voir comme » ouvert par l'admin");
if (started.ok) {
  check(!("token" in started.data), "« Voir comme » (faux serveur) : aucun jeton dans la réponse");
  const raw = (await call("GET", "/api/auth/session")).data;
  const s = account.toSession(raw);
  check(
    s.readOnly === true && s.impersonatedBy === started.data.impersonatedBy && s.account.id === "usr-test-vendeur-1",
    "« Voir comme » (faux serveur) : session relue en lecture seule, admin d'origine conservé",
  );
  keeps(raw, s, "« Voir comme » : session relue, aucune valeur perdue");
}
logout();
const pin = (await call("POST", "/api/auth/verify-pin", { phone: "771000001", pin: "1111" })).data;
keeps(pin.account, account.toAccount(pin.account), "compte renvoyé à la connexion");
logout();
