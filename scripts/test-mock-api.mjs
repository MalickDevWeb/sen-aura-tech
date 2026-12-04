/**
 * Tests de non-régression du faux serveur (mode démo), sans navigateur.  Usage : `npm run test:api`
 * Vérifie, pour chaque domaine, qu'une règle métier est bien appliquée par l'API simulée (codes 2xx / 4xx), et que
 * chaque réponse est conforme au contrat du backend (champs, types, messages d'erreur).
 * `API_URL=http://127.0.0.1:8080 npm run test:api` : mêmes tests contre le vrai backend (base de test) ; les suites
 * qui lisent l'intérieur du faux serveur (`transport/mock`) sont alors sautées.
 */
import { fileURLToPath } from "node:url";
import { preparer } from "./conformite/environnement.mjs";
import { surveiller } from "./conformite/harnais.mjs";

// Faux serveur par défaut ; `API_URL=…` : vrai backend (base de TEST uniquement : ces tests écrivent).
const { mode, jiti, transport, call, viderCookies } = await preparer();
// Chaque réponse est validée contre le contrat du backend (scripts/conformite/contrat-v1.json).
const conformite = surveiller(transport, { uuidStrict: mode === "http" });
const { authApi } = await jiti.import("@/services/api/endpoints/auth.ts");

/** Connexion par la couche API réelle : cookie posé par le serveur, session connue du transport (sans jeton). */
async function login(phone, pin) {
  viderCookies(); // nouvel « appareil » : ni sat_session ni sat_consultation
  const r = await authApi.verifyPin(phone, pin);
  if (!r.ok) throw new Error(`connexion ${phone} : ${r.error}`);
}

let failed = 0;
const check = (cond, label, detail = "") => {
  console.log(`${cond ? "  ok   " : "  ÉCHEC"} ${label}${!cond && detail ? ` → ${detail}` : ""}`);
  if (!cond) failed++;
};

/* ---------------- Commerce ---------------- */
console.log("Commerce");
await login("771000003", "3333");
let orders = (await call("GET", "/api/vendor/orders")).data.orders;
const own = orders.find((o) => !o.isShared && o.canUpdateStatus);
check(!!own, "le vendeur A a une commande modifiable");
if (own) {
  const r1 = await call("PUT", `/api/vendor/orders/${own.id}/status`, { status: "EXPEDIEE" });
  check(r1.ok, "expédier sa commande", r1.error);
  const r2 = await call("PUT", `/api/vendor/orders/${own.id}/status`, { status: "ANNULEE" });
  check(r2.status === 409, "annuler une commande expédiée : refusé (409)", `${r2.status} ${r2.error}`);
}
const shared = orders.find((o) => o.isShared);
if (shared)
  check(
    (await call("PUT", `/api/vendor/orders/${shared.id}/status`, { status: "EXPEDIEE" })).status === 403,
    "commande partagée : statut refusé au vendeur (403)",
  );

/* ---------------- Prestations ---------------- */
console.log("Prestations");
await login("771000002", "2222");
const missions = (await call("GET", "/api/pro/missions")).data.missions;
const accepted = missions.find((m) => m.status === "ACCEPTEE");
if (accepted) {
  const skip = await call("PUT", `/api/pro/missions/${accepted.id}/status`, { status: "SUR_SITE" });
  check(skip.status === 409, "sauter une étape de mission : refusé (409)", `${skip.status}`);
  check(
    (await call("PUT", `/api/pro/missions/${accepted.id}/status`, { status: "EN_ROUTE" })).ok,
    "étape suivante « en route » acceptée",
  );
} else check(false, "mission acceptée disponible pour le test");
const earnings = (await call("GET", "/api/pro/earnings")).data;
const bal = earnings?.earnings?.availableBalanceFCFA ?? earnings?.availableBalanceFCFA ?? 0;
const tooMuch = await call("POST", "/api/pro/payouts/request", {
  amountFCFA: bal + 100000,
  paymentMethod: "WAVE",
  phone: "77 100 00 02",
});
check(
  tooMuch.status === 400 && !!tooMuch.data?.fieldErrors?.amountFCFA,
  "retrait pro au-delà du solde : refusé (400)",
  `${tooMuch.status}`,
);

/* ---------------- Ambassadeurs ---------------- */
console.log("Ambassadeurs");
await login("771000007", "7777");
const prospects = (await call("GET", "/api/ambassadors/prospects/SAT-AMB-0007")).data?.prospects ?? [];
const open = prospects.find((p) => !["PROJET_SIGNE", "PAYE"].includes(p.status));
if (open) {
  const r = await call("PUT", `/api/ambassadors/prospects/${open.id}/status`, { status: "PROJET_SIGNE" });
  check(r.status === 403, "ambassadeur : « projet signé » refusé (403)", `${r.status}`);
  check(
    (await call("PUT", `/api/ambassadors/prospects/${open.id}/status`, { status: "NEGOCIATION" })).ok,
    "ambassadeur : passer en négociation",
  );
}
const low = await call("POST", "/api/ambassadors/payouts/request", {
  amountFCFA: 1000,
  payoutMethod: "WAVE",
  payoutPhone: "77 100 00 07",
});
check(low.status === 400, "retrait ambassadeur sous 5 000 FCFA : refusé (400)", `${low.status}`);
await login("771000009", "9999");
if (open) {
  const signed = await call("PUT", `/api/ambassadors/prospects/${open.id}/status`, {
    status: "PROJET_SIGNE",
    signedAmountFCFA: 2_000_000,
  });
  const c = signed.data?.commission;
  check(
    signed.ok &&
      c?.status === "EN_ATTENTE_PAIEMENT_CLIENT" &&
      c.commissionAmountFCFA === (2_000_000 * c.commissionRatePercent) / 100,
    "admin : projet signé → commission (taux de l'ambassadeur) en attente",
    JSON.stringify(c),
  );
  const paid = await call("PUT", `/api/ambassadors/prospects/${open.id}/status`, { status: "PAYE" });
  check(paid.ok && paid.data.commission?.status === "COMMISSION_VALIDEE", "admin : payé → commission validée");
}

/* ---------------- Academy ---------------- */
console.log("Academy");
await login("771000005", "5555");
const students = (await call("GET", "/api/trainer/students")).data?.enrollments ?? [];
const unfinished = students.find((e) => (e.progressPercent ?? 0) < 100 && !e.certificateId);
if (unfinished) {
  const r = await call("POST", `/api/trainer/enrollments/${unfinished.id}/certificate`, {});
  check(r.status === 409, "certificat avant 100 % : refusé (409)", `${r.status} ${r.error}`);
} else check(false, "apprenant non terminé disponible pour le test");
const tp = await call("POST", "/api/trainer/payouts/request", {
  amountFCFA: 99_000_000,
  paymentMethod: "WAVE",
  phone: "77 100 00 05",
});
check(tp.status === 400, "retrait formateur au-delà du solde : refusé (400)", `${tp.status}`);

/* ---------------- Devis ---------------- */
console.log("Devis");
await login("771000001", "1111");
const quotes = (await call("GET", "/api/quotes")).data.quotes;
const decided = quotes.find((q) => q.status === "VALIDE" || q.status === "REFUSE");
if (decided)
  check(
    (await call("PUT", `/api/quotes/${decided.id}/decision`, { decision: "ACCEPTE" })).status === 409,
    "décision déjà prise : refusée (409)",
  );
const pending = quotes.find((q) => q.status === "PROPOSITION_ENVOYEE");
if (pending) {
  check(
    (await call("PUT", `/api/quotes/${pending.id}/decision`, { decision: "ACCEPTE" })).ok,
    "accepter une proposition valable",
  );
  check(
    (await call("PUT", `/api/quotes/${pending.id}/decision`, { decision: "REFUSE" })).status === 409,
    "changer d'avis après décision : refusé (409)",
  );
}

/* ---------------- Avis & fiabilité ---------------- */
console.log("Avis");
await login("771000001", "1111");
const toRate = (await call("GET", "/api/reviews/pending")).data.items;
check(toRate.length > 0, "le client a des éléments terminés à noter");
const first = toRate[0];
const html = await call("POST", "/api/reviews", {
  subjectType: first.subjectType,
  subjectId: first.subjectId,
  rating: 5,
  comment: "<script>alert(1)</script>",
});
check(
  html.status === 400 && !!html.data?.fieldErrors?.comment,
  "commentaire avec HTML : refusé (400)",
  `${html.status}`,
);
check(
  (await call("POST", "/api/reviews", { subjectType: first.subjectType, subjectId: first.subjectId, rating: 9 }))
    .status === 400,
  "note hors 1–5 : refusée (400)",
);
check(
  (await call("POST", "/api/reviews", { subjectType: "MISSION", subjectId: "MIS-005", rating: 5 })).status === 404,
  "noter l'intervention d'un autre client : refusé (404)",
);
check(
  (
    await call("POST", "/api/reviews", {
      subjectType: first.subjectType,
      subjectId: first.subjectId,
      rating: 4,
      comment: "Très bien.",
    })
  ).status === 201,
  "avis valide publié (201)",
);
check(
  (await call("POST", "/api/reviews", { subjectType: first.subjectType, subjectId: first.subjectId, rating: 4 }))
    .status === 409,
  "deuxième avis sur le même élément : refusé (409)",
);
const commande = toRate.find((i) => i.subjectType === "ORDER" && i.subjectId !== first.subjectId);
check(!!commande, "le client a une commande à noter");
if (commande) {
  const avisCommande = await call("POST", "/api/reviews", {
    subjectType: "ORDER",
    subjectId: commande.subjectId,
    rating: 5,
  });
  check(
    avisCommande.status === 201,
    "avis sur une commande (identifiant commande~vendeur) : publié (201)",
    `${avisCommande.status} ${avisCommande.data?.error ?? ""}`,
  );
}
check((await call("GET", "/api/admin/reliability")).status === 403, "fiabilité réservée à l'admin (403)");
await login("771000009", "9999");
const rel = (await call("GET", "/api/admin/reliability")).data.rows;
check(rel.length > 0 && rel[0].level === "RISQUE", "admin : le moins fiable est en tête", rel[0]?.level);

/* ---------------- Salle de classe ---------------- */
console.log("Salle de classe");
await login("771000006", "6666"); // Cheikh Ba
check(
  (await call("GET", "/api/trainer/courses/CRS-AS-001/classroom")).status === 403,
  "formation d'un autre formateur : refusée (403)",
);
await login("771000005", "5555"); // Aminata Sy
const cr = (await call("GET", "/api/trainer/courses/CRS-AS-001/classroom")).data.classroom;
check(
  cr.modules.length > 0 && cr.assignments.some((a) => a.kind === "QUIZ" && a.questions[0].correctIndex !== undefined),
  "formateur : programme et quiz avec réponses",
);
check(
  (
    await call("POST", "/api/trainer/courses/CRS-AS-001/sessions", {
      title: "Séance test",
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      durationMin: 60,
      link: "https://evil.example.com/x",
    })
  ).status === 400,
  "séance avec lien inconnu : refusée (400)",
);
check(
  (
    await call("POST", "/api/trainer/courses/CRS-AS-001/sessions", {
      title: "Séance test",
      startsAt: new Date(Date.now() + 86400000).toISOString(),
      durationMin: 60,
      link: "https://meet.google.com/abc-defg-hij",
    })
  ).status === 201,
  "séance Google Meet programmée (201)",
);
const badLesson = await call("PUT", "/api/trainer/courses/CRS-AS-001/modules", {
  modules: [
    { title: "Module", lessons: [{ title: "Leçon", type: "VIDEO", url: "javascript:alert(1)", resources: [] }] },
  ],
});
check(badLesson.status === 400, "leçon avec lien javascript: refusée (400)");
await login("771000001", "1111"); // Awa, inscrite
const room = (await call("GET", "/api/classroom/CRS-AS-001")).data.classroom;
const quiz = room.assignments.find((a) => a.kind === "QUIZ");
check(
  !!quiz && quiz.questions.every((q) => q.correctIndex === undefined),
  "apprenante : bonnes réponses cachées avant le quiz",
);
const lessonId = room.modules[0].lessons[0].id;
check((await call("POST", `/api/classroom/CRS-AS-001/lessons/${lessonId}/complete`)).ok, "leçon marquée terminée");
check(
  (await call("POST", `/api/classroom/assignments/${quiz.id}/submit`, { quizAnswers: [1] })).status === 400,
  "quiz incomplet refusé (400)",
);
const passed = await call("POST", `/api/classroom/assignments/${quiz.id}/submit`, { quizAnswers: [1, 0, 1] });
check(passed.status === 201 && passed.data.submission.score === 20, "quiz corrigé automatiquement (20/20)");
check(
  (await call("POST", `/api/classroom/assignments/${quiz.id}/submit`, { quizAnswers: [0, 0, 0] })).status === 409,
  "deuxième tentative refusée (409)",
);
const devoir = room.assignments.find((a) => a.kind === "DEVOIR");
check(
  (await call("POST", `/api/classroom/assignments/${devoir.id}/submit`, { answerText: "<script>x</script>" }))
    .status === 400,
  "rendu avec HTML refusé (400)",
);
const rendu = await call("POST", `/api/classroom/assignments/${devoir.id}/submit`, {
  answerText: "Ma page d'accueil est en ligne.",
  link: "https://github.com/exemple/boutique",
});
check(rendu.status === 201, "devoir rendu (201)");
await login("771000008", "8888"); // Mariama, non inscrite à CRS-AS-001
check((await call("GET", "/api/classroom/CRS-AS-001")).status === 403, "non inscrite : salle de classe refusée (403)");
await login("771000005", "5555");
check(
  (await call("PUT", `/api/trainer/submissions/${rendu.data.submission.id}/grade`, { score: 25 })).status === 400,
  "note au-delà du barème refusée (400)",
);
check(
  (
    await call("PUT", `/api/trainer/submissions/${rendu.data.submission.id}/grade`, {
      score: 16.5,
      feedback: "Bon travail.",
    })
  ).ok,
  "devoir corrigé (16,5/20)",
);

/* ---------------- Identité ---------------- */
console.log("Identité");
await login("771000001", "1111");
const weak = await call("POST", "/api/auth/update-pin", { currentPin: "1111", newPin: "1234" });
check(
  weak.status === 400 && !!weak.data?.fieldErrors?.newPin,
  "nouveau PIN trop simple (1234) : refusé (400)",
  `${weak.status}`,
);
const wrong = await call("POST", "/api/auth/update-pin", { currentPin: "9999", newPin: "4826" });
check(wrong.status === 401, "ancien PIN incorrect : refusé (401)", `${wrong.status}`);
const okPin = await call("POST", "/api/auth/update-pin", { currentPin: "1111", newPin: "4826" });
check(okPin.ok, "changement de PIN valide");
check(
  (await call("POST", "/api/auth/verify-pin", { phone: "771000001", pin: "1111" })).status >= 400,
  "l'ancien PIN ne fonctionne plus",
);

/* ---------------- Idempotence (double clic, double paiement) ---------------- */
console.log("Idempotence");
const { request } = await jiti.import("@/services/api/transport/index.ts");
await login("771000001", "4826");
const panier = {
  items: [{ productId: "PROD-ST-001", quantity: 1 }],
  paymentMethod: "wave",
  customer: { address: "Rue 10, Médina, Dakar" },
};
const [c1, c2] = await Promise.all([
  request("POST", "/api/checkout/process", { body: panier }),
  request("POST", "/api/checkout/process", { body: { ...panier } }),
]);
check(c1.ok && c2.ok, "double clic sur « Commander » : deux réponses", `${c1.error} ${c2.error}`);
check(
  c1.data?.order?.id === c2.data?.order?.id,
  "double clic : une seule commande créée",
  `${c1.data?.order?.id} ${c2.data?.order?.id}`,
);
const cle = "test-cle-unique-0001";
const k1 = await request("POST", "/api/checkout/process", { body: panier, idempotencyKey: cle });
const k2 = await request("POST", "/api/checkout/process", {
  body: { ...panier, items: [{ productId: "PROD-ST-002", quantity: 1 }] },
  idempotencyKey: cle,
});
check(k1.ok && k2.status === 422, "même clé pour une autre commande : refusée (422)", `${k1.status} ${k2.status}`);

/* ---------------- Suites par sujet (scripts/api-tests/*.mjs) ---------------- */
// Chaque fichier exporte `default async ({ call, request, login, check, jiti })` ; exécutés par ordre alphabétique.
const { readdirSync } = await import("node:fs");
const SUITES = fileURLToPath(new URL("./api-tests/", import.meta.url));
const { readFileSync } = await import("node:fs");
for (const file of readdirSync(SUITES)
  .filter((f) => f.endsWith(".mjs"))
  .sort()) {
  if (mode === "http" && readFileSync(SUITES + file, "utf8").includes("transport/mock")) {
    console.log(`(suite ${file} sautée : elle lit l'intérieur du faux serveur)`);
    continue;
  }
  const suite = await import(new URL(`./api-tests/${file}`, import.meta.url).href);
  await suite.default({ call, request, login, check, jiti });
}

failed += conformite.rapport();
console.log(failed ? `\n${failed} cas en échec` : "\nL'API applique toutes les règles, conformément au contrat");
process.exit(failed ? 1 : 0);
