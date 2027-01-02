/**
 * Tests des règles métier pures (src/domains/*, src/shared/domain).  Usage : `npm run test:domains`
 * Sans dépendance de test : chaque règle est vérifiée par des cas concrets ; code 1 si un cas échoue.
 */
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const jiti = createJiti(import.meta.url, { alias: { "@/": SRC, "@": SRC } });

let failed = 0;
const check = (cond, label) => {
  console.log(`${cond ? "  ok   " : "  ÉCHEC"} ${label}`);
  if (!cond) failed++;
};

/* ---------------- Offres de recrutement ---------------- */
const recruitment = await jiti.import("@/services/api/contract/domains/recrutement/schemas.ts");
const offerVisuals = await jiti.import("@/features/community/pages/JoinPage/offer-visuals.ts");
const offerInput = {
  title: "Développeur web",
  type: "EMPLOI",
  location: "Dakar",
  workMode: "HYBRIDE",
  description: "Contribuer au développement de la plateforme.",
  profile: "Expérience en développement web.",
  deadline: "",
};
const minimalOffer = recruitment.recruitmentOfferSchema.safeParse({
  title: "Opportunité ouverte",
  description: "Contribuer à un projet avec une équipe motivée.",
});
check(
  minimalOffer.success &&
    !recruitment.recruitmentOfferSchema.safeParse({
      type: "EMPLOI",
      location: "Dakar",
      workMode: "HYBRIDE",
      profile: "Expérience en développement web.",
    }).success,
  "offre flexible : détails facultatifs, titre et description obligatoires",
);
const externalOffer = recruitment.recruitmentOfferSchema.safeParse({
  ...offerInput,
  imageUrl: " https://res.cloudinary.com/sat/image/upload/offre.webp ",
  applicationEmail: " Recrutement@Exemple.sn ",
});
check(
  externalOffer.success &&
    externalOffer.data.imageUrl === "https://res.cloudinary.com/sat/image/upload/offre.webp" &&
    externalOffer.data.applicationEmail === "recrutement@exemple.sn",
  "offre externe : photo https acceptée, e-mail nettoyé et normalisé",
);
check(
  !recruitment.recruitmentOfferSchema.safeParse({ ...offerInput, imageUrl: "http://example.com/image.jpg" }).success &&
    !recruitment.recruitmentOfferSchema.safeParse({ ...offerInput, applicationEmail: "adresse-invalide" }).success,
  "offre externe : photo non https et e-mail invalide refusés",
);
const internalOffer = recruitment.recruitmentOfferSchema.safeParse({
  ...offerInput,
  imageUrl: "  ",
  applicationEmail: "",
});
check(
  internalOffer.success &&
    internalOffer.data.imageUrl === undefined &&
    internalOffer.data.applicationEmail === undefined,
  "offre interne : champs facultatifs vides restent absents",
);
check(
  offerVisuals.offerVisual({ ...offerInput, imageUrl: "https://res.cloudinary.com/sat/offre.webp" }) ===
    "https://res.cloudinary.com/sat/offre.webp" &&
    offerVisuals.offerVisual(offerInput) === "/images/pages/banner-code.webp",
  "fiche d'offre : photo personnalisée ou visuel automatique",
);
const applicationHref = offerVisuals.offerApplicationHref("recrutement@exemple.sn", "Développeur web");
check(
  applicationHref.startsWith("mailto:recrutement@exemple.sn?subject=") &&
    decodeURIComponent(applicationHref).includes("CV en pièce jointe"),
  "candidature externe : e-mail prérempli rappelant la pièce jointe du CV",
);

/* ---------------- Catégories et offres prestataires ---------------- */
const categories = await jiti.import("@/config/system-config/categories.ts");
const workspace = await jiti.import("@/services/api/contract/domains/workspace/schemas.ts");
const providerGroups = categories.categoryGroups([
  { id: "tailleur", label: "Tailleur", active: true },
  { id: "disabled", label: "Désactivée", active: false },
]);
check(
  categories
    .activeCategories([
      { id: "tailleur", label: "Tailleur" },
      { id: "disabled", label: "Désactivée", active: false },
    ])
    .map((item) => item.id)
    .join() === "tailleur",
  "catégorie désactivée exclue des choix publics, activation par défaut conservée",
);
check(
  providerGroups.length === 2 && providerGroups[0].keywords.includes("Tailleur"),
  "catégorie prestataire dynamique utilisable dans le filtre",
);
const quoteOffer = {
  id: "offre-quote",
  title: "Confection de boubou",
  pricingMode: "QUOTE",
  photos: [],
  videos: [],
  isActive: true,
  isArchived: false,
};
check(
  workspace.proProfileUpdateSchema.safeParse({ hourlyRateFCFA: "", serviceOffers: [quoteOffer] }).success,
  "tarif horaire vide accepté et offre sur devis sans montant",
);
check(
  !workspace.proProfileUpdateSchema.safeParse({
    serviceOffers: [{ ...quoteOffer, pricingMode: "FIXED" }],
  }).success,
  "offre forfaitaire sans montant refusée",
);
const offersWithArchive = Array.from({ length: 11 }, (_, i) => ({
  ...quoteOffer,
  id: `offre-${i}`,
  isArchived: i === 10,
}));
check(
  workspace.proProfileUpdateSchema.safeParse({ serviceOffers: offersWithArchive }).success,
  "offre archivée exclue du quota de dix prestations actives",
);

/* ---------------- Noyau partagé ---------------- */
const k = await jiti.import("@/shared/domain/index.ts");
console.log("Noyau partagé");
check(k.fcfa("1 250 000") === 1250000 && k.fcfa(-5) === 0 && k.fcfa(10.6) === 11, "fcfa() : texte, négatif, arrondi");
check(k.shareOf(100001, 70) === 70000, "shareOf : 70 % arrondi à l'inférieur");
check(
  k.availableBalance(100000, 30000, 20000) === 50000 && k.availableBalance(10, 20, 0) === 0,
  "solde disponible jamais négatif",
);
check(
  !!k.withdrawalError(4000, 100000) && !!k.withdrawalError(200000, 100000) && k.withdrawalError(10000, 100000) === null,
  "retrait : minimum 5 000 et plafond au solde",
);
const vat = k.splitVat(684000, 18);
check(vat.ht === 579661 && vat.vat === 104339 && vat.ht + vat.vat === 684000, "TVA 18 % : HT + TVA = TTC");

/* ---------------- Commerce ---------------- */
const c = await jiti.import("@/domains/commerce/index.ts");
console.log("Commerce");
check(
  c.checkOrderStatusChange("EXPEDIEE", "ANNULEE") === "Une commande déjà expédiée ne peut plus être annulée.",
  "expédiée → annulée refusé",
);
check(!!c.checkOrderStatusChange("LIVREE", "EN_ATTENTE")?.includes("livrée"), "livrée est définitive");
check(!!c.checkOrderStatusChange("ANNULEE", "LIVREE")?.includes("annulée"), "annulée est définitive");
check(c.checkOrderStatusChange("EN_ATTENTE", "EN_PREPARATION") === null, "en attente → en préparation permis");
check(
  c.restocksOnChange("EN_PREPARATION", "ANNULEE") && !c.restocksOnChange("ANNULEE", "ANNULEE"),
  "stock restitué seulement à l'annulation",
);
const lines = [
  { vendorId: "A", quantity: 1, unitPriceFCFA: 545000 },
  { vendorId: "B", quantity: 2, unitPriceFCFA: 289000 },
  { vendorId: "A", quantity: 3, unitPriceFCFA: 1000 },
];
const a = c.vendorShare(lines, "A");
check(
  a.subtotalFCFA === 548000 && a.itemsCount === 4 && a.isShared && a.lineIndexes.join() === "0,2",
  "commande mixte : part du vendeur A",
);
check(c.vendorShare(lines, "Z") === null, "vendeur sans ligne : rien");
check(c.vendorNextStatuses("EN_ATTENTE", true).length === 0, "commande partagée : le vendeur ne change pas le statut");
check(c.vendorNextStatuses("EXPEDIEE", false).join() === "LIVREE", "expédiée : seule action « livrée »");
check(
  c.paymentLifecycle.can("EN_ATTENTE", "SUCCES") && !c.paymentLifecycle.can("SUCCES", "EN_ATTENTE"),
  "paiement confirmé définitif",
);
check(c.cartTotal([{ productId: "p", name: "x", unitPriceFCFA: 1000, quantity: 3 }]) === 3000, "total du panier");
check(
  !!c.checkStock({ productId: "p", name: "Écran", unitPriceFCFA: 1, quantity: 5, stock: 2 })?.includes("2 disponibles"),
  "stock insuffisant signalé",
);
check(c.clampQuantity(500, 7) === 7 && c.clampQuantity(0, 7) === 1, "quantité bornée au stock");

/* ---------------- Prestations ---------------- */
const pr = await jiti.import("@/domains/prestations/index.ts");
console.log("Prestations");
check(
  pr.checkMissionStep("ACCEPTEE", "EN_ROUTE") === null && !!pr.checkMissionStep("ACCEPTEE", "SUR_SITE"),
  "missions : une étape à la fois, sans saut",
);
check(
  !!pr.checkMissionStep("DISPONIBLE", "EN_ROUTE")?.includes("Acceptez") &&
    !!pr.checkMissionStep("TERMINEE", "EN_ROUTE")?.includes("close"),
  "mission non acceptée ou close : refus",
);
check(pr.nextMissionStep("TRAVAUX_EN_COURS") === "TERMINEE", "après les travaux : clôture");
check(
  !pr.clientPhoneVisible({ admin: false, assignedToViewer: true, accepted: false }) &&
    pr.clientPhoneVisible({ admin: false, assignedToViewer: true, accepted: true }),
  "téléphone client visible seulement après acceptation",
);
check(
  pr.checkBookingChange("EN_ATTENTE", "CONFIRMEE") === null && !!pr.checkBookingChange("TERMINEE", "ANNULEE"),
  "réservation : cycle respecté",
);
check(
  pr.isDuplicateBooking([{ clientId: "c", proId: "p", date: "d", time: "t", status: "CONFIRMEE" }], {
    clientId: "c",
    proId: "p",
    date: "d",
    time: "t",
  }),
  "même créneau refusé",
);
const e = pr.proEarnings(
  [100000, 30000],
  [
    { amountFCFA: 20000, status: "PAYE" },
    { amountFCFA: 5000, status: "EN_ATTENTE" },
    { amountFCFA: 90000, status: "REJETE" },
  ],
);
check(
  e.totalEarnedFCFA === 130000 && e.availableBalanceFCFA === 105000 && e.pendingPayoutFCFA === 5000,
  "portefeuille pro : rejetés ignorés",
);
check(
  !!pr.checkProPayout(900000, 105000) && pr.checkProPayout(10000, 105000) === null,
  "retrait pro plafonné au solde",
);

/* ---------------- Ambassadeurs ---------------- */
const am = await jiti.import("@/domains/ambassadeurs/index.ts");
console.log("Ambassadeurs");
check(am.nextMatricule(["SAT-AMB-0007", "SAT-AMB-0021", null]) === "SAT-AMB-0022", "matricule suivant");
check(am.ambassadorPath("SAT-AMB-0007") === "/ambassadeurs?amb=SAT-AMB-0007", "lien du QR code");
check(
  !!am.checkProspectStatusChange("NEGOCIATION", "PROJET_SIGNE", false) &&
    am.checkProspectStatusChange("NEGOCIATION", "PROJET_SIGNE", true) === null,
  "« signé » réservé à l'admin",
);
check(am.ambassadorSelectableStatuses("PAYE").length === 0, "projet payé : plus d'action ambassadeur");
check(
  am.defaultCommissionRate(4200000) === 20 &&
    am.defaultCommissionRate(400000) === 10 &&
    am.commissionAmount(4200000, 15) === 630000,
  "barème et montant de commission",
);
check(
  am.commissionStatusAfter("PROJET_SIGNE") === "EN_ATTENTE_PAIEMENT_CLIENT" &&
    am.commissionStatusAfter("PAYE", "EN_ATTENTE_PAIEMENT_CLIENT") === "COMMISSION_VALIDEE" &&
    am.commissionStatusAfter("PERDU", "EN_ATTENTE_PAIEMENT_CLIENT") === "ANNULEE",
  "cycle des commissions",
);
const b = am.ambassadorBalance(
  [
    { commissionAmountFCFA: 630000, status: "COMMISSION_VALIDEE" },
    { commissionAmountFCFA: 50000, status: "EN_ATTENTE_PAIEMENT_CLIENT" },
  ],
  [
    { amountFCFA: 300000, status: "PAYE" },
    { amountFCFA: 30000, status: "EN_ATTENTE" },
  ],
);
check(
  b.availableForWithdrawalFCFA === 300000 && b.pendingFCFA === 50000,
  "solde ambassadeur = acquis − payé − demandé",
);
check(
  !!am.checkAmbassadorPayout(1000, 300000) && am.checkAmbassadorPayout(20000, 300000) === null,
  "retrait ambassadeur : minimum 5 000",
);
check(
  am.applicationLifecycle.can("VALIDE", "SUSPENDU") && !am.applicationLifecycle.can("REFUSE", "VALIDE"),
  "candidature : refus définitif, suspension réversible",
);

/* ---------------- Academy ---------------- */
const ac = await jiti.import("@/domains/academy/index.ts");
const courseWhatsAppGroups = await jiti.import("@/features/academy/components/courseWhatsAppGroup.ts");
console.log("Academy");
check(
  courseWhatsAppGroups.courseWhatsAppGroupUrlFor("course-1", [
    {
      id: "group-1",
      courseId: "course-1",
      courseTitle: "Formation 1",
      whatsappGroupUrl: " https://chat.whatsapp.com/example ",
    },
    {
      id: "group-2",
      courseId: "course-2",
      courseTitle: "Formation 2",
      whatsappGroupUrl: "https://chat.whatsapp.com/other",
    },
  ]) === "https://chat.whatsapp.com/example" &&
    courseWhatsAppGroups.courseWhatsAppGroupUrlFor("course-3", []) === undefined &&
    courseWhatsAppGroups.courseWhatsAppGroupUrlFor("course-1", [
      {
        id: "group-1",
        courseId: "course-1",
        courseTitle: "Formation 1",
        whatsappGroupUrl: "javascript:alert(1)",
      },
    ]) === undefined,
  "groupe WhatsApp dédié : lien exact par formation, absent ou non HTTPS ignoré",
);
check(
  courseWhatsAppGroups.httpsWhatsAppGroupUrl(" https://chat.whatsapp.com/example ") ===
    "https://chat.whatsapp.com/example" &&
    courseWhatsAppGroups.httpsWhatsAppGroupUrl("http://chat.whatsapp.com/example") === undefined,
  "groupe WhatsApp API : seules les URL HTTPS sont affichées",
);
check(
  ac.initialEnrollmentStatus(45000) === "EN_ATTENTE" && ac.initialEnrollmentStatus(0) === "GRATUIT",
  "inscription payante en attente, gratuite acquise",
);
check(ac.hasCourseAccess("PAYE") && !ac.hasCourseAccess("EN_ATTENTE"), "accès au contenu seulement payé ou gratuit");
check(
  !!ac.checkCertificateIssue(80) &&
    !!ac.checkCertificateIssue(100, "SAT-CERT-2026-0101") &&
    ac.checkCertificateIssue(100) === null &&
    ac.checkCertificateIssue(100, "SAT-CERT-2026-0101", true) === null &&
    ac.canIssueCertificate(100, undefined, true) &&
    !ac.canIssueCertificate(80, undefined, true),
  "réémission permise après révocation, seulement à 100 %",
);
check(
  ac.nextCertificateNumber(["SAT-CERT-2026-0042", "SAT-CERT-2026-0101", "SAT-CERT-2025-0300"], 2026) ===
    "SAT-CERT-2026-0102",
  "numéro de certificat suivant",
);
check(
  ac.courseDeletionMode(3) === "archiver" && ac.courseDeletionMode(0) === "definitive",
  "formation avec inscrits archivée, sans inscrit supprimée",
);
const t = ac.trainerEarnings(
  [
    { coursePriceFCFA: 50000, paymentStatus: "PAYE" },
    { coursePriceFCFA: 30000, paymentStatus: "EN_ATTENTE" },
  ],
  [{ amountFCFA: 10000, status: "PAYE" }],
);
check(
  t.totalEarnedFCFA === 35000 && t.pendingFCFA === 21000 && t.availableBalanceFCFA === 25000,
  "honoraires formateur 70 %",
);

/* ---------------- Devis ---------------- */
const dv = await jiti.import("@/domains/devis/index.ts");
const quoteContracts = await jiti.import("@/services/api/contract/domains/quotes/schemas.ts");
console.log("Devis");
const quoteSubmit = {
  pole: "SOLUTIONS_NUMERIQUES",
  serviceTitle: "Site vitrine",
  description: "Création d'un site vitrine pour le cabinet.",
  options: [],
  region: "Dakar",
  userName: "Awa Ndiaye",
  userPhone: "771000001",
};
check(
  quoteContracts.quoteSubmitSchema.safeParse(quoteSubmit).success &&
    quoteContracts.quoteSubmitSchema.safeParse({
      ...quoteSubmit,
      prospectId: "550e8400-e29b-41d4-a716-446655440000",
    }).success &&
    !quoteContracts.quoteSubmitSchema.safeParse({ ...quoteSubmit, prospectId: "pas-un-uuid" }).success,
  "devis : association facultative à un prospect par UUID valide",
);
const now = new Date("2026-12-01T12:00:00Z");
check(
  dv.checkClientDecision("PROPOSITION_ENVOYEE", "2026-12-10", now) === null,
  "décision possible sur une proposition valide",
);
check(
  !!dv.checkClientDecision("PROPOSITION_ENVOYEE", "2026-11-20", now)?.includes("expiré"),
  "proposition expirée refusée",
);
check(
  !!dv.checkClientDecision("VALIDE") && !!dv.checkClientDecision("EN_ATTENTE"),
  "décision déjà prise / pas de proposition",
);
check(
  !!dv.checkProposal("VALIDE") && dv.checkProposal("PROPOSITION_ENVOYEE") === null,
  "proposition révisable tant que non acceptée",
);
check(
  dv.checkClientCancellation("EN_ATTENTE") === null && !!dv.checkClientCancellation("EN_ETUDE"),
  "annulation seulement avant étude",
);
check(
  dv.isDuplicateQuote(
    { userId: "u", serviceTitle: "Site", description: "x", createdAt: "2026-12-01T11:55:00Z" },
    { userId: "u", serviceTitle: "Site ", description: "x" },
    now,
  ),
  "double envoi détecté",
);

/* ---------------- Avis ---------------- */
const av = await jiti.import("@/domains/avis/index.ts");
console.log("Avis");
check(
  av.checkReviewable({ type: "MISSION", status: "EN_COURS", isOwner: true, alreadyReviewed: false }) !== null,
  "intervention non terminée : pas encore notable",
);
check(
  av.checkReviewable({ type: "MISSION", status: "TERMINEE", isOwner: true, alreadyReviewed: false }) === null,
  "intervention terminée : notable",
);
check(
  av.checkReviewable({ type: "ORDER", status: "LIVREE", isOwner: true, alreadyReviewed: true }) !== null,
  "un seul avis par élément",
);
check(
  av.checkReviewable({ type: "COURSE", progressPercent: 30, isOwner: true, alreadyReviewed: false }) !== null &&
    av.checkReviewable({ type: "COURSE", progressPercent: 60, isOwner: true, alreadyReviewed: false }) === null,
  "formation : notable à partir de 50 %",
);
check(
  av.checkReviewable({ type: "BOOKING", status: "TERMINEE", isOwner: false, alreadyReviewed: false }) !== null,
  "seul le client concerné peut noter",
);
check(
  av.reliability([]).level === "NOUVEAU" && av.reliability([5, 5]).level === "NOUVEAU",
  "peu d'avis : niveau « Peu d'avis »",
);
check(av.reliability([5, 5, 4, 5]).level === "FIABLE", "bons avis : Fiable");
check(
  av.reliability([2, 1, 2]).level === "RISQUE" && av.reliability([5, 1, 1, 2, 5]).level === "RISQUE",
  "plusieurs mauvais avis : Risque élevé",
);
check(av.reliability([4, 3, 3, 4]).level === "A_SURVEILLER", "avis mitigés : À surveiller");
check(av.reliability([4, 5, 3]).average === 4, "moyenne à une décimale");

/* ---------------- Intelligence commerciale ---------------- */
const intelligence = await jiti.import("@/domains/intelligence/index.ts");
const intelligenceContract = await jiti.import("@/services/api/contract/domains/intelligence.ts");
const prospectsCsv = await jiti.import("@/features/admin/components/tabs/AdminIntelligenceTab/prospects-csv.ts");
const actionDeadline = await jiti.import("@/features/admin/components/tabs/AdminIntelligenceTab/action-deadline.ts");
const prospectQuery = await jiti.import("@/features/admin/components/tabs/AdminIntelligenceTab/prospect-query.ts");
const activitySearch = await jiti.import("@/features/admin/components/tabs/AdminIntelligenceTab/activity-search.ts");
const intelligenceEndpoints = await jiti.import("@/services/api/contract/domains/intelligence-endpoints.ts");
const apiContexts = await jiti.import("@/services/api/contexts.ts");
console.log("Intelligence commerciale");
const sampleProspectCsv = prospectsCsv.serializeProspectsCsv([
  {
    id: "prospect-1",
    name: '=HYPERLINK("https://example.test","Ouvrir")',
    sector: "Commerce, détail",
    city: "Dakar",
    address: 'Rue "principale"',
    websiteUrl: "https://example.test",
    phone: "+221 77 000 00 00",
    status: "GAGNE",
    nextAction: undefined,
    nextActionAt: undefined,
    createdAt: "2027-01-01T10:00:00Z",
    updatedAt: "2027-01-01T11:00:00Z",
  },
]);
check(
  sampleProspectCsv.startsWith('\uFEFF"Nom"') &&
    sampleProspectCsv.includes('"\'=HYPERLINK(""https://example.test"",""Ouvrir"")"') &&
    sampleProspectCsv.includes('"Commerce, détail"') &&
    sampleProspectCsv.includes('"Rue ""principale"""') &&
    sampleProspectCsv.includes(`"${intelligence.PROSPECT_STATUS_LABELS.GAGNE}"`),
  "export CSV : accents, séparateurs, guillemets, statut et formule sûre",
);
check(
  prospectsCsv.serializeProspectsCsv([]).split("\r\n").length === 1,
  "export CSV : liste vide conserve seulement l'en-tête",
);
const deadlineNow = new Date(2027, 0, 1, 13);
check(
  actionDeadline.getProspectActionDeadline(new Date(2027, 0, 1, 12, 59).toISOString(), deadlineNow) === "overdue" &&
    actionDeadline.getProspectActionDeadline(new Date(2027, 0, 1, 14).toISOString(), deadlineNow) === "today",
  "prochaine action : échéance passée ou à faire aujourd'hui",
);
check(
  actionDeadline.getProspectActionDeadline(new Date(2027, 0, 2, 9).toISOString(), deadlineNow) === "tomorrow" &&
    actionDeadline.getProspectActionDeadline(new Date(2027, 0, 3, 9).toISOString(), deadlineNow) === "upcoming" &&
    actionDeadline.getProspectActionDeadline("date invalide", deadlineNow) === "invalid",
  "prochaine action : demain, plus tard et échéance invalide",
);
const overdueProspectQuery = prospectQuery.buildProspectQuery(
  { search: "  Cabinet ", city: " Dakar ", status: "", overdue: true },
  2,
  100,
);
const regularProspectQuery = prospectQuery.buildProspectQuery({
  search: "",
  city: "",
  status: "",
  overdue: false,
});
check(
  overdueProspectQuery.overdue === true &&
    overdueProspectQuery.search === "Cabinet" &&
    overdueProspectQuery.city === "Dakar" &&
    overdueProspectQuery.page === 2 &&
    overdueProspectQuery.limit === 100,
  "filtre prospects en retard transmis à la liste et à l'export",
);
check(!Object.hasOwn(regularProspectQuery, "overdue"), "filtre prospects désactivé omis de la requête");
const sampleProspectActivities = [
  {
    id: "activity-call",
    prospectId: "prospect-1",
    activityType: "CALL",
    title: "Appel de suivi",
    occurredAt: "2027-01-01T10:00:00Z",
    detail: "Échéance à confirmer",
  },
  {
    id: "activity-email",
    prospectId: "prospect-1",
    activityType: "EMAIL",
    title: "Proposition envoyée",
    occurredAt: "2027-01-01T11:00:00Z",
    detail: "Devis transmis",
  },
];
check(
  activitySearch
    .filterProspectActivities(sampleProspectActivities, "ALL", "echeance")
    .map((activity) => activity.id)
    .join() === "activity-call",
  "journal prospect : recherche sans casse ni accents dans les détails",
);
check(
  activitySearch
    .filterProspectActivities(sampleProspectActivities, "EMAIL", "devis")
    .map((activity) => activity.id)
    .join() === "activity-email" &&
    activitySearch.filterProspectActivities(sampleProspectActivities, "CALL", "devis").length === 0,
  "journal prospect : recherche textuelle combinée au filtre par type",
);
const prospectListEndpoint = intelligenceEndpoints.INTELLIGENCE_ENDPOINTS.find(
  (endpoint) => endpoint.id === "intelligence.prospects.list",
);
check(
  prospectListEndpoint?.request?.includes("overdue?=boolean"),
  "contrat frontend : filtre d'échéance déclaré sur la liste des prospects",
);
check(
  apiContexts.contextOfPath("/api/v1/intelligence/prospects") === "intelligence",
  "routes Intelligence rattachées à leur domaine API",
);
check(
  apiContexts.contextOfPath("/api/v1/intelligence/discovery") === "intelligence",
  "recherche publique rattachée au domaine Intelligence",
);
const dailyCandidatesEndpoint = intelligenceContract.INTELLIGENCE_ENDPOINTS.find(
  (endpoint) => endpoint.id === "intelligence.discovery.dailyCandidates",
);
const dailyCandidatesDismissEndpoint = intelligenceContract.INTELLIGENCE_ENDPOINTS.find(
  (endpoint) => endpoint.id === "intelligence.discovery.dailyCandidates.dismiss",
);
const dailyCandidatesImportedEndpoint = intelligenceContract.INTELLIGENCE_ENDPOINTS.find(
  (endpoint) => endpoint.id === "intelligence.discovery.dailyCandidates.imported",
);
check(
  dailyCandidatesEndpoint?.method === "GET" &&
    dailyCandidatesEndpoint.permission?.action === "lire" &&
    dailyCandidatesDismissEndpoint?.method === "PATCH" &&
    dailyCandidatesImportedEndpoint?.method === "PATCH",
  "file quotidienne : lecture, écartement et import manuel déclarés dans le contrat API",
);
const outcomeAnalyticsEndpoint = intelligenceContract.INTELLIGENCE_ENDPOINTS.find(
  (endpoint) => endpoint.id === "intelligence.analytics.outcomes",
);
check(
  outcomeAnalyticsEndpoint?.method === "GET" &&
    outcomeAnalyticsEndpoint.path === "/api/v1/intelligence/analytics/outcomes" &&
    outcomeAnalyticsEndpoint.permission?.action === "lire",
  "historique CRM : résultats agrégés protégés par la permission de lecture",
);
const outcomeAnalytics = {
  overall: { wins: 3, losses: 2, sampleSize: 5 },
  bySector: [{ sector: "Commerce", wins: 2, losses: 1, sampleSize: 3 }],
  bySectorCity: [{ sector: "Commerce", city: "Dakar", wins: 1, losses: 1, sampleSize: 2 }],
};
check(
  intelligence.findProspectOutcomeBenchmark(outcomeAnalytics, "commerce", "DAKAR")?.scope === "SECTOR_CITY",
  "benchmark CRM : correspondance exacte secteur et ville, sans casse",
);
check(
  intelligence.findProspectOutcomeBenchmark(outcomeAnalytics, "Commerce", "Thiès")?.scope === "SECTOR",
  "benchmark CRM : repli explicite sur le secteur si la ville manque",
);
check(
  intelligence.findProspectOutcomeBenchmark(outcomeAnalytics, "Transport", "Dakar")?.scope === "OVERALL",
  "benchmark CRM : base globale clairement distincte en l'absence de segment comparable",
);
const validDiscovery = intelligenceContract.intelligenceDiscoverySearchSchema.safeParse({
  city: "Thiès",
  category: "COMMERCE",
});
check(
  validDiscovery.success && validDiscovery.data.limit === 20,
  "recherche gratuite : filtres acceptés et limite par défaut bornée",
);
check(
  !intelligenceContract.intelligenceDiscoverySearchSchema.safeParse({
    city: "Paris",
    category: "COMMERCE",
  }).success &&
    !intelligenceContract.intelligenceDiscoverySearchSchema.safeParse({
      city: "Dakar",
      category: "COMMERCE",
      limit: 51,
    }).success,
  "recherche gratuite : ville non prise en charge et limite excessive refusées",
);
for (const category of intelligenceContract.INTELLIGENCE_DISCOVERY_CATEGORIES) {
  const ideas = intelligence.suggestCommercialProjects(category.toLowerCase());
  check(
    ideas.length > 0 && ideas.every((idea) => idea.service && idea.reasonToExplore && idea.questionToValidate),
    `pistes de projets ${category} : conseil contextualisé avec question de validation`,
  );
}
check(
  intelligence.suggestCommercialProjects("AUTRE")[0].questionToValidate.length > 0,
  "piste de projet générique : besoin à confirmer avec le prospect",
);
const verifiedContactSource = {
  id: "source-verified",
  type: "OFFICIAL_SITE",
  title: "Site officiel",
  url: "https://example.sn",
};
const verifiedContactEvidence = {
  id: "evidence-verified",
  sourceId: "source-verified",
  claimType: "VERIFIED",
  statement: "L’organisation a publié son catalogue de services en 2026.",
  status: "VERIFIEE",
  verifiedAt: "2027-01-01T10:00:00Z",
  verifiedByUserId: "admin-1",
};
const contactPlaybook = intelligence.buildProspectContactPlaybook(
  { websiteUrl: "https://example.sn", phone: "+221771234567" },
  [verifiedContactSource],
  [
    verifiedContactEvidence,
    { ...verifiedContactEvidence, id: "evidence-unverified", status: "A_VERIFIER" },
    { ...verifiedContactEvidence, id: "evidence-no-source", sourceId: "missing-source" },
    { ...verifiedContactEvidence, id: "evidence-no-verifier", verifiedByUserId: undefined },
  ],
);
check(
  contactPlaybook.verifiedFacts.length === 1 &&
    contactPlaybook.verifiedFacts[0].statement === verifiedContactEvidence.statement &&
    contactPlaybook.verifiedFacts[0].sourceName === "Site officiel" &&
    contactPlaybook.channels.length === 2 &&
    contactPlaybook.openingTemplate?.includes("[reprendre un fait vérifié ci-dessus]"),
  "plan de contact : seuls les faits vérifiés et sourcés servent à la personnalisation",
);
const emptyContactPlaybook = intelligence.buildProspectContactPlaybook(
  {},
  [],
  [{ ...verifiedContactEvidence, status: "A_VERIFIER" }],
);
check(
  emptyContactPlaybook.verifiedFacts.length === 0 &&
    emptyContactPlaybook.openingTemplate === undefined &&
    emptyContactPlaybook.channels.length === 0,
  "plan de contact : sans fait vérifié, aucune accroche personnalisée n’est proposée",
);
check(
  intelligence.canTransitionProspectStatus("RENDEZ_VOUS", "DEVIS") &&
    intelligence.canTransitionProspectStatus("NOUVEAU", "DEVIS") &&
    intelligence.canTransitionProspectStatus("DEVIS", "GAGNE") &&
    !intelligence.canTransitionProspectStatus("NOUVEAU", "GAGNE"),
  "pipeline commercial : transitions autorisées et saut interdit",
);
check(
  intelligence.deriveCommercialOutcome([]).outcome === "SANS_DEVIS" &&
    intelligence.deriveCommercialOutcome([{ id: "DEV-1", status: "PROPOSITION_ENVOYEE" }]).outcome === "EN_COURS" &&
    intelligence.deriveCommercialOutcome([{ id: "DEV-2", status: "VALIDE" }]).outcome === "CONTRAT_ACCEPTE" &&
    intelligence.deriveCommercialOutcome([{ id: "DEV-3", status: "VALIDE", paymentStatus: "PAYE" }]).outcome ===
      "VENTE_CONFIRME" &&
    intelligence.deriveCommercialOutcome([{ id: "DEV-4", status: "REFUSE" }]).outcome === "PERDU",
  "résultat commercial : dérivé uniquement des statuts vérifiés des devis",
);
check(
  JSON.stringify(
    intelligence.formatCommercialReferrals({
      referrerName: "Moussa Fall",
      referrerCode: "AMB-0001",
      partnerName: "Sahel Pro",
      partnerCode: "PART-001",
    }),
  ) === JSON.stringify(["Ambassadeur : Moussa Fall", "Partenaire : Sahel Pro"]),
  "devis lié : ambassadeur et partenaire rendus avec leurs noms retenus",
);
check(
  apiContexts.contextOfPath("/api/v1/intelligence/prospects/123/analyses") === "intelligence",
  "analyse IA rattachée au domaine Intelligence",
);
const validationEndpoint = intelligenceContract.INTELLIGENCE_ENDPOINTS.find(
  (endpoint) => endpoint.id === "intelligence.analyses.validation",
);
check(
  validationEndpoint?.method === "PATCH" &&
    validationEndpoint.path === "/api/v1/intelligence/prospects/:id/analyses/:analysisId/validation" &&
    validationEndpoint.permission?.action === "modifier",
  "validation humaine protégée par la permission de modification",
);
const monitoringEndpoint = intelligenceContract.INTELLIGENCE_ENDPOINTS.find(
  (endpoint) => endpoint.id === "intelligence.monitoring.get",
);
check(
  monitoringEndpoint?.method === "GET" &&
    monitoringEndpoint.path === "/api/v1/intelligence/prospects/:id/monitoring" &&
    monitoringEndpoint.permission?.action === "lire" &&
    apiContexts.contextOfPath("/api/v1/intelligence/prospects/123/monitoring") === "intelligence",
  "veille quotidienne rattachée au domaine et limitée à la lecture admin",
);
const monitoringReviewEndpoint = intelligenceContract.INTELLIGENCE_ENDPOINTS.find(
  (endpoint) => endpoint.id === "intelligence.monitoring.review",
);
check(
  monitoringReviewEndpoint?.method === "PATCH" &&
    monitoringReviewEndpoint.path === "/api/v1/intelligence/prospects/:id/monitoring/review" &&
    monitoringReviewEndpoint.permission?.action === "modifier",
  "consultation d'un relevé exige la permission de modification",
);
const statisticsEndpoint = intelligenceContract.INTELLIGENCE_ENDPOINTS.find(
  (endpoint) => endpoint.id === "intelligence.prospects.statistics",
);
check(
  statisticsEndpoint?.method === "GET" &&
    statisticsEndpoint.path === "/api/v1/intelligence/prospects/statistics" &&
    statisticsEndpoint.permission?.action === "lire",
  "statistiques globales protégées par la permission de lecture",
);
const validProspect = intelligenceContract.intelligenceProspectCreateSchema.safeParse({
  name: "Cabinet Awa",
  city: "Dakar",
  websiteUrl: "https://cabinet-awa.sn",
  phone: "+221 77 123 45 67",
  nextActionAt: "2026-12-31T10:00:00Z",
});
check(
  validProspect.success &&
    validProspect.data.city === "Dakar" &&
    validProspect.data.websiteUrl === "https://cabinet-awa.sn",
  "création prospect : champs valides acceptés",
);
const prospectWithoutOptionals = intelligenceContract.intelligenceProspectCreateSchema.safeParse({
  name: "Cabinet Awa",
  city: "",
  websiteUrl: "",
  phone: "",
});
check(
  prospectWithoutOptionals.success &&
    prospectWithoutOptionals.data.city === undefined &&
    prospectWithoutOptionals.data.websiteUrl === undefined &&
    prospectWithoutOptionals.data.phone === undefined,
  "création prospect : champs facultatifs vides omis",
);
check(
  !intelligenceContract.intelligenceProspectCreateSchema.safeParse({ name: "A" }).success &&
    !intelligenceContract.intelligenceProspectCreateSchema.safeParse({
      name: "Cabinet Awa",
      websiteUrl: "http://example.sn",
    }).success &&
    !intelligenceContract.intelligenceProspectCreateSchema.safeParse({
      name: "Cabinet Awa",
      websiteUrl: "https://cabinet-awa.sn",
      phone: "123",
    }).success,
  "création prospect : nom trop court, site non HTTPS et téléphone invalide refusés",
);
check(
  !intelligenceContract.intelligenceEvidenceCreateSchema.safeParse({
    sourceId: "11111111-1111-4111-8111-111111111111",
    claimType: "VERIFIED",
    statement: "Le site est disponible.",
    status: "A_VERIFIER",
    confidence: "HIGH",
  }).success,
  "création preuve : un fait vérifié doit avoir le statut vérifié",
);
check(
  intelligence.normalizeProspectName("  École  N'Diaye  ") === "ecole n diaye" &&
    intelligence.normalizeProspectPhone("77 123 45 67") === "+221771234567",
  "prospect : nom et téléphone sénégalais normalisés",
);
check(
  intelligence.isDuplicateProspect([{ name: "Cabinet Awa", city: "Dakar", phone: "771234567" }], {
    name: "CABINET AWa",
    city: "Dakar",
    phone: "",
  }),
  "prospect : doublon détecté par nom et ville",
);
check(
  intelligence.isDuplicateProspect([{ name: "Maison A", city: "Thiès", phone: "+221771234567" }], {
    name: "Maison B",
    city: "Thiès",
    phone: "77 123 45 67",
  }),
  "prospect : même numéro détecté malgré une autre raison sociale",
);
const validSource = {
  id: "source-1",
  type: "OFFICIAL_SITE",
  url: "https://example.com/page",
  accessedAt: "2026-12-31T10:00:00Z",
};
check(intelligence.validateCommercialSource(validSource) === null, "source publique HTTPS valide");
check(
  intelligenceContract.intelligenceSourceCreateSchema.safeParse({
    type: "OPENSTREETMAP",
    url: "https://www.openstreetmap.org/node/42",
    accessedAt: "2026-12-31T10:00:00Z",
  }).success,
  "source OpenStreetMap reconnue par le contrat",
);
check(
  !!intelligence.validateCommercialSource({ ...validSource, url: "javascript:alert(1)" }) &&
    !!intelligence.validateCommercialSource({ ...validSource, publishedAt: "hier" }),
  "source : URL ou date invalide refusée",
);
check(
  !!intelligence.validateCommercialEvidence({
    id: "e-1",
    sourceId: "source-1",
    claimType: "VERIFIED",
    statement: "Le site est disponible.",
    status: "A_VERIFIER",
    confidence: "HIGH",
    recordedAt: "2026-12-31T10:00:00Z",
  }),
  "fait vérifié impossible sans vérification",
);
check(
  intelligence.validateCommercialEvidence({
    id: "e-1",
    sourceId: "source-1",
    claimType: "FACT",
    statement: "Le site est disponible.",
    status: "VERIFIEE",
    confidence: "HIGH",
    recordedAt: "2026-12-31T10:00:00Z",
    verifiedAt: "2026-12-31T10:30:00Z",
    verifiedByUserId: "user-1",
  }) === null,
  "information vérifiée exige et accepte sa date et son responsable",
);
check(
  !!intelligence.validateCommercialEvidence({
    id: "e-1",
    sourceId: "source-1",
    claimType: "FACT",
    statement: "Le site est disponible.",
    status: "VERIFIEE",
    confidence: "HIGH",
    recordedAt: "2026-12-31T10:00:00Z",
    verifiedAt: "2026-12-31T10:30:00Z",
  }),
  "information vérifiée refusée sans responsable",
);
const score = intelligence.scoreProspect({
  needDigital: 80,
  urgency: 60,
  offerFit: 90,
  evidenceQuality: 70,
  accessibility: 50,
  evidenceFactors: ["site officiel consulté", "besoin déduit du métier"],
});
check(score.total === 75 && score.explainableFactors.length === 2, "score explicable pondéré et borné");

/* ---------------- Salle de classe (Academy) ---------------- */
const lms = await jiti.import("@/domains/academy/index.ts");
const classroomContract = await jiti.import("@/services/api/contract/domains/classroom.ts");
console.log("Salle de classe");
check(
  classroomContract.modulesSaveSchema.safeParse({
    modules: [{ title: "Module", published: true, opensAt: "2026-12-05T10:00:00.000Z", lessons: [] }],
  }).success &&
    !classroomContract.modulesSaveSchema.safeParse({
      modules: [{ title: "Module", published: true, opensAt: "demain", lessons: [] }],
    }).success,
  "date d’ouverture facultative validée au format ISO",
);
check(
  lms.checkMeetingLink("https://meet.google.com/abc-defg-hij") === null &&
    lms.checkMeetingLink("https://us02web.zoom.us/j/123") === null,
  "liens Meet et Zoom acceptés",
);
check(
  !!lms.checkMeetingLink("http://meet.google.com/x") &&
    !!lms.checkMeetingLink("https://exemple-pirate.com/meet") &&
    !!lms.checkMeetingLink("javascript:alert(1)"),
  "http, domaine inconnu et javascript: refusés",
);
const t0 = Date.parse("2026-12-10T18:00:00Z");
check(
  lms.sessionState("2026-12-10T18:00:00Z", 60, t0 - 20 * 60000) === "A_VENIR" &&
    lms.sessionState("2026-12-10T18:00:00Z", 60, t0 - 10 * 60000) === "OUVERTE",
  "salle ouverte 15 min avant",
);
check(
  lms.sessionState("2026-12-10T18:00:00Z", 60, t0 + 30 * 60000) === "EN_COURS" &&
    lms.sessionState("2026-12-10T18:00:00Z", 60, t0 + 61 * 60000) === "TERMINEE",
  "en cours puis terminée",
);
const qz = lms.gradeQuiz([1, 0, 0], [1, 0, 1], 80);
check(
  qz.correct === 2 && qz.score === 13.5 && qz.percent === 67 && !qz.passed,
  "quiz : 2/3 → 13,5/20, sous le seuil de 80 %",
);
check(
  lms.gradeQuiz([1, 0, 1], [1, 0, 1], 80).passed && lms.gradeQuiz([1, 0, 1], [1, 0, 1], 80).score === 20,
  "quiz parfait : 20/20, réussi",
);
check(
  lms.lessonProgress(2, 5) === 40 && lms.lessonProgress(9, 5) === 100 && lms.lessonProgress(1, 0) === 0,
  "progression par leçons bornée",
);
check(
  !!lms.checkSubmission({ kind: "QUIZ", alreadySubmitted: true, graded: true, hasContent: false, quizComplete: true }),
  "quiz : une seule tentative",
);
check(
  !!lms.checkSubmission({ kind: "DEVOIR", alreadySubmitted: false, graded: false, hasContent: false }),
  "devoir vide refusé",
);
check(
  lms.checkSubmission({ kind: "DEVOIR", alreadySubmitted: true, graded: false, hasContent: true }) === null,
  "devoir non corrigé : modifiable",
);
check(!!lms.checkGrade(21, 20) && lms.checkGrade(15.5, 20) === null, "note bornée au barème");

/* ---------------- Identité : équipe (grille des rôles, périmètre, délégations) ---------------- */
const eq = await jiti.import("@/domains/identite/index.ts");
console.log("Identité : équipe");
const formations = {
  id: "academy.formations",
  module: "academy",
  label: "Formations",
  actions: ["lire", "creer", "modifier"],
  reserved: false,
};
const securite = {
  id: "plateforme.securite",
  module: "plateforme",
  label: "Sécurité",
  actions: ["lire", "modifier"],
  reserved: true,
};
const site = { id: "contenu.site", module: "contenu", label: "Site", actions: ["modifier"], reserved: false };
let g = eq.toggleCell([], formations, "modifier");
check(g.length === 2 && eq.hasPermission(g, "academy.formations", "lire"), "cocher une action coche « lire » d'office");
check(eq.toggleCell(g, formations, "lire").length === 0, "décocher « lire » vide la ligne");
check(
  eq.toggleCell([], formations, "valider").length === 0 && eq.toggleCell([], securite, "lire").length === 0,
  "case non proposée ou réservée : inactive",
);
g = eq.toggleRow([], formations);
check(
  g.length === 3 && eq.rowFull(g, formations) && eq.toggleRow(g, formations).length === 0,
  "« Tout » : coche puis vide la ligne",
);
g = eq.toggleColumn([], [formations, securite, site], "modifier");
check(
  g.length === 3 && !g.some((p) => p.resource === "plateforme.securite"),
  "colonne : seulement les lignes qui la proposent",
);
check(eq.toggleColumn(g, [formations, securite, site], "modifier").length === 1, "colonne pleine : décochée partout");
check(eq.toggleCell([], site, "modifier").length === 1, "ressource sans « lire » : l'action seule");
const cat = [formations, securite, site];
const n = eq.normalizePermissions(
  [
    { resource: "academy.formations", action: "creer" },
    { resource: "academy.formations", action: "creer" },
  ],
  cat,
);
check(n.ok && n.permissions.length === 2, "normalisation : doublon fusionné, « lire » ajouté");
check(eq.normalizePermissions([], cat).problem?.code === "EMPTY", "aucune permission refusée");
check(
  eq.normalizePermissions([{ resource: "plateforme.securite", action: "lire" }], cat).problem?.code === "RESERVED",
  "ressource réservée refusée",
);
check(
  eq.normalizePermissions([{ resource: "academy.formations", action: "valider" }], cat).problem?.code === "UNKNOWN",
  "action non proposée refusée",
);
const comptes = [{ resource: "identite.comptes", action: "lire" }];
check(
  eq.scopeAccepted(comptes, { type: "REGION", value: "Thiès" }) &&
    !eq.scopeAccepted([{ resource: "support.tickets", action: "lire" }], { type: "REGION", value: "Thiès" }),
  "périmètre REGION : seulement sur les ressources à région",
);
check(
  eq.scopeAccepted(comptes, { type: "ALL" }) && !eq.scopeAccepted(comptes, { type: "CATEGORY", value: "x" }),
  "TOUT toujours accepté, CATEGORY jamais",
);
check(eq.sameRegion("Thiès", " thies ") && !eq.sameRegion("", ""), "régions comparées sans casse ni accents");
const teamNow = Date.parse("2026-12-04T12:00:00Z");
check(
  eq.shouldExpire({ status: "SUSPENDUE", endsAt: "2026-12-01T00:00:00Z" }, teamNow) &&
    !eq.shouldExpire({ status: "RETIREE", endsAt: "2026-12-01T00:00:00Z" }, teamNow),
  "expiration : délégation ouverte et fin passée",
);
check(
  !eq.delegationEffective({ status: "ACTIVE", startsAt: "2026-12-05T00:00:00Z", endsAt: null }, teamNow),
  "délégation future : pas encore de droits",
);
check(
  !eq.datesValid("2026-12-04T00:00:00Z", "2026-12-03T00:00:00Z", teamNow) &&
    eq.datesValid("2026-12-04T00:00:00Z", null, teamNow),
  "dates : fin après le début et dans le futur",
);

/* ---------------- Partenaires : barème (mêmes seuils et arrondi que le serveur) ---------------- */
const pa = await jiti.import("@/domains/partenaires/index.ts");
console.log("Partenaires : barème");
const com = (m) => pa.partnerCommissionFor(m);
check(com(99_999).rate === 10 && com(99_999).amount === 9_999, "99 999 FCFA : 10 %, arrondi inférieur (9 999)");
check(com(100_000).rate === 12 && com(100_000).amount === 12_000, "100 000 FCFA : seuil atteint → 12 %");
check(com(500_000).rate === 15 && com(999_999).rate === 15, "500 000 à 999 999 FCFA : 15 %");
check(com(1_000_000).rate === 20, "1 000 000 FCFA : 20 %");

/* ---------------- Messages de décision (WhatsApp de l'admin) ---------------- */
const dm = await jiti.import("@/services/notifications/messages/decisions.ts");
const df = await jiti.import("@/services/notifications/messages/decisions-followup.ts");
console.log("Messages de décision");
const amb = dm.ambassadorValidatedMessage("Awa Diop", "SAT-AMB-0007");
check(
  amb.includes("Awa Diop") && amb.includes("SAT-AMB-0007") && amb.includes("/espace") && amb.includes("même numéro"),
  "ambassadeur validé : nom, matricule, lien de l'espace, compte avec le même numéro",
);
check(
  dm.ambassadorRefusedMessage("Awa", "Dossier incomplet").includes("Dossier incomplet") &&
    !dm.ambassadorRefusedMessage("Awa", "  ").includes("Motif"),
  "refus : motif affiché seulement s'il est renseigné",
);
check(dm.partnerValidatedMessage("Moussa", "Kane SARL", "PART-0003").includes("PART-0003"), "partenaire : numéro");
check(dm.ambassadorValidatedMessage("", null).includes("Bonjour *à vous*"), "nom absent : salutation neutre");
check(
  df.candidatureMessage("Awa", "EN_ETUDE") === "" && df.candidatureMessage("Awa", "RETENUE", "Dev").includes("« Dev »"),
  "candidature : rien à annoncer en étude ; poste cité quand elle est retenue",
);

/* ---------------- Saisies (noms, textes, téléphones, montant en lettres) ---------------- */
const fv = await jiti.import("@/shared/validation/fields.ts");
const pv = await jiti.import("@/shared/utils/phoneValidator.ts");
const { numberToFrenchWords: lettres } = await jiti.import("@/services/documents/numberToFrenchWords.ts");
console.log("Saisies");
const nom = fv.personName("Le nom");
check(nom.safeParse("N\u2019Diaye").data === "N'Diaye", "nom tapé sur iPhone (N’Diaye) accepté, ramené à N'Diaye");
check(nom.safeParse("Ba\u2011Sow").data === "Ba-Sow", "tiret insécable ramené à -");
check(!nom.safeParse("<b>Awa</b>").success, "nom avec balise refusé");
const desc = fv.longText("La description", { min: 5, max: 500 });
check(
  ["Puissance onduleur = 5 kVA", "Montant = 150 000 FCFA", "Nombre de personnes = 12"].every(
    (t) => desc.safeParse(t).success,
  ),
  "texte avec « = » accepté (onduleur, montant, personnes)",
);
check(
  ['<img src=x onerror="a()">', "clic onclick=x", "javascript:alert(1)", "ONLOAD = x"].every(
    (t) => !desc.safeParse(t).success,
  ),
  "balises, attributs onclick= / onload= et javascript: refusés",
);
check(
  pv.validateSenegalPhone("72 123 45 67").isValid === false &&
    pv.validateSenegalPhone("30 123 45 67").isValid === false,
  "inscription : préfixes 72 / 30 refusés comme au paiement et au serveur",
);
check(
  ["77", "78", "76", "70", "75", "71", "33"].every((p) => pv.validateSenegalPhone(`${p}1234567`).isValid),
  "inscription : les 7 préfixes du serveur acceptés",
);
check(lettres(200000) === "deux cent mille francs CFA.", "200 000 : « deux cent mille »");
check(lettres(80000) === "quatre-vingt mille francs CFA.", "80 000 : « quatre-vingt mille »");
check(lettres(1000000) === "un million de francs CFA.", "1 000 000 : « un million de francs CFA »");
check(lettres(2000000) === "deux millions de francs CFA.", "2 000 000 : « deux millions de »");
check(lettres(200000000) === "deux cents millions de francs CFA.", "200 000 000 : « deux cents millions »");
check(lettres(1000000000) === "un milliard de francs CFA.", "1 000 000 000 : « un milliard »");
check(
  lettres(1250080) === "un million deux cent cinquante mille quatre-vingts francs CFA.",
  "1 250 080 : quatre-vingts en fin de nombre",
);
check(lettres(71) === "soixante-et-onze francs CFA." && lettres(1) === "un franc CFA.", "71 et 1 franc");
check(lettres(684000) === "six cent quatre-vingt-quatre mille francs CFA.", "684 000");

console.log(failed ? `\n${failed} cas en échec` : "\nToutes les règles sont respectées");
process.exit(failed ? 1 : 0);
