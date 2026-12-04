/** Services de la plateforme (mappers/platform.ts) : réponse type Rust/Postgres et réponses du faux serveur. */
import { call, check, jiti, keeps, login, logout, same } from "./_harness.mjs";

const platform = await jiti.import("@/services/api/mappers/platform.ts");

/* ---------------- Réponse « Rust / Postgres » ---------------- */
const rustInvoice = {
  invoice_number: "FAC-2026-0012",
  transaction_ref: "TXN-2026-0012-AB12",
  issue_date: "2026-12-03",
  payment_status: "payee",
  document_type: null,
  seller_info: {
    company_name: "SEN AURA TECH SARL",
    tagline: "",
    address: "Dakar",
    phone: "+221 70 533 46 11",
    email: "",
    website: "www.senauratech.com",
    ninea: "",
    rccm: "",
  },
  client_info: { name: "Awa Ndiaye", phone: "+221 77 100 00 01", email: null },
  items: [{ description: "Site vitrine", quantity: "2", unit_price_fcfa: "75000", total_fcfa: "150000" }],
  subtotal_fcfa: "150000",
  vat_rate: "18",
  vat_fcfa: "27000",
  total_fcfa: "177000",
  total_eur: "269.83",
  total_usd: "295",
  payment_method: "WAVE",
};
const inv = platform.toInvoiceDocument(rustInvoice);
check(
  inv.totalFCFA === 177000 &&
    inv.vatRate === 18 &&
    inv.totalEUR === 269.83 &&
    inv.items[0].unitPriceFCFA === 75000 &&
    inv.items[0].quantity === 2,
  "facture : NUMERIC (texte) → nombres",
);
check(
  inv.paymentStatus === "PAYEE" &&
    inv.sellerInfo.companyName === "SEN AURA TECH SARL" &&
    inv.clientInfo.name === "Awa Ndiaye" &&
    !("email" in inv.clientInfo),
  "facture : snake_case, casse corrigée, null → absent",
);
check(
  platform.toInvoiceDocument({ ...rustInvoice, payment_status: "SUCCESS" }).paymentStatus === "EN_ATTENTE",
  "statut de facture inconnu → EN_ATTENTE (jamais une fausse « payée »)",
);

const up = platform.toUploadResult({
  secureUrl: "https://res.cloudinary.com/x/a.png",
  publicId: "sen_aura_avatars/a",
  format: "png",
  bytes: "2048",
  originalFilename: "a.png",
  resourceType: "image",
  persisted: "true",
});
check(
  up.secure_url === "https://res.cloudinary.com/x/a.png" &&
    up.public_id === "sen_aura_avatars/a" &&
    up.bytes === 2048 &&
    up.original_filename === "a.png" &&
    up.persisted === true,
  "téléversement : forme camelCase acceptée, taille en texte → nombre",
);

const ai = platform.toAiChatResponse({
  response: "Bonjour",
  demo: 1,
  suggested_pole: "conseil",
  suggested_service_title: "Audit",
});
check(
  ai.suggestedPole === "CONSEIL" && ai.demo === true && ai.suggestedServiceTitle === "Audit",
  "assistant IA : pôle suggéré (casse corrigée)",
);
check(
  platform.toAiChatResponse({ response: "x", suggestedPole: "SPATIAL" }).suggestedPole === undefined,
  "pôle inconnu → aucune suggestion",
);

check(
  same(platform.toSiteConfigResponse({ config: null }), { config: null }) &&
    platform.toSiteConfigResponse({ config: "oops" }).config === null,
  "configuration : null ou valeur non-objet → null",
);
const site = { branding: { name: "SEN AURA TECH" }, custom_key: [1, 2] };
check(platform.toSiteConfigResponse({ config: site }).config === site, "configuration : objet libre transmis tel quel");
const health = platform.toHealth({
  service: "api",
  database_configured: "true",
  read_database: "false",
  outbox_lag_seconds: "3",
  timestamp: 1764756000000,
});
check(
  health.databaseConfigured === true &&
    health.readDatabase === false &&
    health.outboxLagSeconds === 3 &&
    health.timestamp === new Date(1764756000000).toISOString(),
  "santé : booléens et nombre en texte, horodatage epoch → ISO",
);
check(
  platform.toMessageQueued({ message_id: 7 }).queued === false,
  "e-mail : `queued` absent → false (rien n'est affiché comme envoyé)",
);

/* ---------------- Faux serveur : aucune valeur du contrat perdue ---------------- */
const cfg = (await call("GET", "/api/config")).data;
check(
  same(platform.toSiteConfigResponse(cfg), { config: cfg.config ?? null }),
  "configuration du site (faux serveur) inchangée",
);
const h = (await call("GET", "/api/health")).data;
keeps(h, platform.toHealth(h), "santé du service");
const uc = (await call("GET", "/api/upload/config")).data;
keeps(uc, platform.toUploadConfig(uc), "configuration des téléversements");
await login("771000001", "1111");
const uploaded = (
  await call("POST", "/api/upload", {
    file: "data:image/png;base64,iVBORw0KGgo=",
    filename: "a.png",
    folder: "sen_aura_avatars",
    resourceType: "image",
  })
).data;
keeps(uploaded, platform.toUploadResult(uploaded), "téléversement d'une image");
const chat = (await call("POST", "/api/ai/chat", { message: "Je veux un site web pour ma boutique" })).data;
keeps(chat, platform.toAiChatResponse(chat), "réponse de l'assistant IA");
const generated = (
  await call("POST", "/api/invoices/generate", {
    items: [{ description: "Site vitrine", quantity: 2, unitPriceFCFA: 75000, totalFCFA: 150000 }],
    includeVAT: true,
  })
).data;
keeps(generated.invoice, platform.toInvoiceDocument(generated.invoice), "facture générée");
logout();
