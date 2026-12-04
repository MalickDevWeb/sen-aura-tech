/** Devis (mappers/quotes.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login, same } from "./_harness.mjs";

const q = await jiti.import("@/services/api/mappers/quotes.ts");

const rustQuote = {
  id: "DEV-2026-0042",
  user_id: "u1",
  user_name: "Awa Ndiaye",
  user_phone: "+221 77 100 00 01",
  user_email: null,
  user_region: "Dakar",
  pole: "infrastructures_techniques",
  service_title: "Vidéosurveillance",
  description: "4 caméras",
  region: "Dakar",
  budget_fcfa: "500000",
  options: ["Accès mobile", 4],
  timeframe: null,
  status: "proposition_envoyee",
  client_decision: "pending",
  proposal_amount_fcfa: "470000.00",
  valid_until: "2026-12-17",
  published_at: 1764770000,
  admin_notes: "Sous 5 jours",
  items: [
    { description: "Kit 4 caméras", quantity: "1", unit_price_fcfa: "395000", total_fcfa: "395000" },
    "ligne illisible",
  ],
  project_type: "Installation",
  referrer_code: "AMB-2026-001",
  decided_at: null,
  created_at: "2026-11-25T10:00:00Z",
};
const quote = q.toQuote(rustQuote);
check(
  quote.budgetFCFA === 500000 &&
    quote.proposalAmountFCFA === 470000 &&
    quote.items[0].unitPriceFCFA === 395000 &&
    quote.items[0].totalFCFA === 395000,
  "montants NUMERIC (texte) → nombres",
);
check(quote.items.length === 1 && quote.items[0].quantity === 1, "lignes : élément illisible écarté, quantité lue");
check(
  quote.status === "PROPOSITION_ENVOYEE" &&
    quote.pole === "INFRASTRUCTURES_TECHNIQUES" &&
    quote.clientDecision === "PENDING",
  "valeurs fermées : casse corrigée",
);
check(
  quote.userEmail === undefined && !("timeframe" in quote) && !("decidedAt" in quote),
  "null → champ optionnel absent",
);
check(same(quote.options, ["Accès mobile", "4"]), "options : textes (nombre converti)");
check(
  quote.validUntil === "2026-12-17" && quote.publishedAt.startsWith("2025-12-03"),
  "dates : AAAA-MM-JJ gardée, epoch (secondes) → ISO",
);
check(
  quote.projectType === "Installation" && quote.referrerCode === "AMB-2026-001",
  "champs du devis complet (nature, parrain)",
);

const cancelled = q.toQuote({
  ...rustQuote,
  status: "annule",
  payment_status: "paye",
  paid_at: "2026-11-30T12:00:00Z",
  cancelled_at: "2026-12-02T09:00:00Z",
  cancel_reason: "Chantier abandonné",
  partner_code: "PART-001",
  partner_name: "Teranga Digital SARL",
});
check(
  cancelled.status === "ANNULE" && cancelled.paymentStatus === "PAYE" && cancelled.paidAt.startsWith("2026-11-30"),
  "devis annulé après paiement : statut et règlement lus",
);
check(
  cancelled.cancelReason === "Chantier abandonné" && cancelled.partnerCode === "PART-001",
  "motif d'annulation et partenaire apporteur",
);
check(
  q.toQuote({ ...rustQuote, payment_status: "gratuit" }).paymentStatus === undefined,
  "règlement illisible → absent",
);

const odd = q.toQuoteRequest({ id: "DEV-X", status: "PAID", pole: "ESPACE", client_decision: "maybe" });
check(odd.status === "EN_ATTENTE", "statut inconnu → EN_ATTENTE (jamais un faux « validé »)");
check(
  odd.pole === "SOLUTIONS_NUMERIQUES" && odd.clientDecision === undefined,
  "pôle inconnu → pôle par défaut ; décision illisible → absente (jamais « acceptée »)",
);

/* ---------------- Faux serveur : aucune valeur du contrat perdue ---------------- */
await login("771000001", "1111");
const mine = (await call("GET", "/api/quotes")).data.quotes;
keeps(mine, mine.map(q.toQuote), `devis du client (${mine.length})`);
const clientQuotes = (await call("GET", "/api/client/quotes")).data.quotes;
keeps(clientQuotes, clientQuotes.map(q.toQuoteRequest), `devis de l'espace client (${clientQuotes.length})`);
await login("771000009", "9999");
const all = (await call("GET", "/api/db/quotes")).data.quotes;
keeps(all, all.map(q.toQuote), `devis admin (${all.length})`);
