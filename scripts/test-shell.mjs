/**
 * Tests du contrat de la coque et des ports (sans navigateur).  Usage : `npm run test:shell`
 * Session locale, panier, événements typés, registre des modules, paiement et stockage. La session httpOnly et
 * « Voir comme » chez le vrai serveur : scripts/recette/parcours/05-coque-session.mjs.
 */
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

// Navigateur minimal : stockage en mémoire, ouverture de liens enregistrée
const mem = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
  };
};
const opened = [];
globalThis.window = globalThis;
globalThis.localStorage = mem();
globalThis.sessionStorage = mem();
globalThis.open = (url) => opened.push(url);
globalThis.location = { assign: (url) => opened.push(`NAV ${url}`), search: "", pathname: "/" };

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const jiti = createJiti(import.meta.url, { alias: { "@/": SRC, "@": SRC } });

let failed = 0;
const check = (cond, label) => {
  console.log(`${cond ? "  ok   " : "  ÉCHEC"} ${label}`);
  if (!cond) failed++;
};

const shell = await jiti.import("@/shared/shell/index.ts");
const { store } = await jiti.import("@/shared/state/store.ts");

/* ---------------- Événements ---------------- */
console.log("Événements typés");
let got = null;
const off = shell.on("CATALOG_UPDATED", (p) => (got = p));
shell.emit("CATALOG_UPDATED", { productId: "p1" });
check(got?.productId === "p1", "emit → on reçoit le contenu");
off();
shell.emit("CATALOG_UPDATED", { productId: "p2" });
check(got?.productId === "p1", "désabonnement effectif");
let hits = 0;
const offAll = shell.onAny(["ORDER_COMPLETED", "COURSE_ENROLLED"], () => hits++);
shell.emit("ORDER_COMPLETED", {});
shell.emit("COURSE_ENROLLED", "c1");
offAll();
shell.emit("ORDER_COMPLETED", {});
check(hits === 2, "onAny : plusieurs événements, un seul désabonnement");

/* ---------------- Session ---------------- */
console.log("Session");
const s0 = shell.getSession();
check(s0.isLoggedIn === false && shell.getSession().user === s0.user, "déconnecté ; lecture cohérente");
await shell.sessionActions.loginWithPhone("771000003", "Awa Test", "CLIENT", "Dakar", "");
const s1 = shell.getSession();
check(s1 !== s0 && s1.isLoggedIn && !!s1.user.id, "connexion : nouvelle session, même sans composant abonné");
await shell.sessionActions.logout();
check(shell.getSession().isLoggedIn === false, "déconnexion visible");

/* ---------------- Panier ---------------- */
console.log("Panier");
const product = { id: "p-test", name: "Clavier", priceFCFA: 12500, stock: 3 };
const c0 = shell.getCart();
shell.cartActions.add(product, 2);
const c1 = shell.getCart();
check(c1 !== c0 && c1.count === 2 && c1.totalFCFA === 25000, "ajout : nombre et total à jour");
shell.cartActions.add(product, 5);
check(shell.getCart().count === 3, "quantité bornée au stock (règle Commerce)");
shell.cartActions.remove("p-test");
check(shell.getCart().count === 0 && store.cart.length === 0, "retrait");

/* ---------------- Fenêtres ---------------- */
console.log("Fenêtres");
const dlg = await jiti.import("@/shared/shell/dialogs.ts");
const p1 = shell.confirmAction({ message: "Supprimer ?" });
dlg.closeDialog(true);
check((await p1) === true, "confirmation acceptée");
const p2 = shell.askText({ title: "Motif", message: "…" });
const p3 = shell.confirmAction({ message: "Autre" }); // remplace la saisie en cours
check((await p2) === undefined, "fenêtre remplacée : la précédente est annulée");
dlg.closeDialog(false);
check((await p3) === false, "confirmation refusée");
const p4 = shell.askText({ title: "Motif", message: "…" });
dlg.closeDialog("Hors délai");
check((await p4) === "Hors délai", "saisie transmise");

/* ---------------- Registre des modules ---------------- */
console.log("Registre des modules");
const load = async () => () => null;
const shop = shell.defineModule({
  id: "shop",
  label: "Boutique",
  toggle: "boutique",
  pages: [{ tab: "boutique", path: "/boutique", load, chrome: "shop" }],
});
const home = shell.defineModule({ id: "home", label: "Accueil", pages: [{ tab: "home", path: "/", load }] });
const reg = shell.createModuleRegistry([home, shop]);
check(reg.pageForPath("/boutique/")?.module.id === "shop" && reg.pageForPath("/")?.tab === "home", "page par chemin");
check(reg.pageForTab("boutique")?.chrome === "shop", "page par onglet");
check(!reg.isOpen("boutique", () => false) && reg.isOpen("home", () => false), "interrupteur du Pilotage");
const dup = shell.checkModules([shop, { id: "x", label: "X", pages: [{ tab: "y", path: "/boutique", load }] }]);
check(dup.length === 1 && dup[0].includes("/boutique"), "chemin déclaré deux fois détecté");
check(
  shell.checkModules([{ id: "z", label: "Z", pages: [{ tab: "z", path: "Mauvais", load }] }]).length === 1,
  "chemin invalide",
);
const lender = { id: "docs", label: "Docs", panels: { "documents.mes-documents": load } };
check(shell.createModuleRegistry([home, lender]).panelFor("documents.mes-documents") === load, "panneau prêté trouvé");
check(
  shell.checkModules([lender, { ...lender, id: "docs2" }]).some((e) => e.includes("panneau")),
  "panneau déclaré deux fois détecté",
);

/* ---------------- Registre réel de l'application ---------------- */
console.log("Registre de l'application");
const { moduleRegistry } = await jiti.import("@/app/modules/index.ts");
const { TAB_PATHS } = await jiti.import("@/shared/routes.ts");
const { DEFAULT_MODULES, TAB_MODULES, isTabOpen } = await jiti.import("@/config/system-config/modules.ts");
const SHELL_TABS = ["dashboard"]; // espace connecté : servi par la coque
const missing = Object.keys(TAB_PATHS).filter((t) => !SHELL_TABS.includes(t) && !moduleRegistry.pageForTab(t));
check(missing.length === 0, `chaque page publique a son module${missing.length ? ` (manque : ${missing})` : ""}`);
const wrong = moduleRegistry.pages.filter((p) => TAB_PATHS[p.tab] !== p.path).map((p) => p.tab);
check(wrong.length === 0, `mêmes adresses que le site actuel${wrong.length ? ` (écart : ${wrong})` : ""}`);
const toggles = Object.entries(TAB_MODULES).filter(
  ([tab, key]) => moduleRegistry.pageForTab(tab)?.module.toggle !== key,
);
check(toggles.length === 0, `mêmes interrupteurs du Pilotage${toggles.length ? ` (écart : ${toggles})` : ""}`);
check(
  DEFAULT_MODULES.projects && DEFAULT_MODULES.donations,
  "Projets et Dons sont ouverts par défaut pour les configurations existantes",
);
const projectsClosed = { modules: { ...DEFAULT_MODULES, projects: false } };
check(
  !isTabOpen(projectsClosed, "projects") && isTabOpen(projectsClosed, "donations"),
  "fermer Projets ne ferme pas la page Dons",
);
const donationsClosed = { modules: { ...DEFAULT_MODULES, donations: false } };
check(
  !isTabOpen(donationsClosed, "donations") && isTabOpen(donationsClosed, "projects"),
  "fermer Dons ne ferme pas la page Projets",
);
check(
  typeof moduleRegistry.panelFor("documents.mes-documents") === "function",
  "« Mes documents » prêté par le module documents",
);
check(
  typeof moduleRegistry.panelFor("partenaires.candidature") === "function",
  "« Devenir partenaire » prêté par le module partners",
);
// (le chargement réel des pages — composants TSX — est vérifié dans le navigateur)
check(
  moduleRegistry.pages.every((p) => typeof p.load === "function"),
  `les ${moduleRegistry.pages.length} pages se chargent à la demande`,
);

/* ---------------- Paiement ---------------- */
console.log("Paiement");
const pay = await jiti.import("@/services/payments/index.ts");
const start = await pay.startPayment({
  purpose: "ORDER",
  reference: "CMD-42",
  amountFCFA: 25000,
  customer: { name: "Awa", phone: "770000000" },
  items: [{ name: "Clavier", quantity: 2, priceFCFA: 12500 }],
});
check(
  start.mode === "manual" && start.url.startsWith("https://wa.me/") && opened.length === 1,
  "WhatsApp manuel ouvert",
);
check(decodeURIComponent(start.url).includes("CMD-42"), "référence dans le message");
check(pay.paymentLabel("WAVE") === "Wave" && pay.paymentLabel("OM") === "Orange Money", "libellés unifiés");
pay.setPaymentGateway({ id: "fake", start: async () => ({ mode: "redirect", url: "https://pay.example/x" }) });
await pay.startPayment({ purpose: "COURSE", reference: "INS-1", amountFCFA: 1, customer: { name: "A" } });
check(opened.at(-1) === "NAV https://pay.example/x", "adaptateur remplacé : redirection");
pay.setPaymentGateway(null);

/* ---------------- Idempotence : routes qui portent Idempotency-Key ---------------- */
console.log("Idempotence");
const { isIdempotentRoute } = await jiti.import("@/services/api/transport/idempotence.ts");
const UID = "01a24683-a52d-70a7-83e3-b433b25f847d";
check(
  isIdempotentRoute("POST", `/api/ambassadors/payouts/${UID}/process`),
  "traitement d'un retrait d'ambassadeur : clé",
);
check(isIdempotentRoute("POST", "/api/v1/commerce/commandes/CMD-2026-0002/annulation"), "annulation de commande : clé");
check(isIdempotentRoute("POST", "/api/v1/paiements/paiements?x=1"), "préfixe paiements : clé (paramètres ignorés)");
check(!isIdempotentRoute("POST", "/api/ambassadors/payouts//process"), "segment vide : pas de correspondance");
check(!isIdempotentRoute("GET", `/api/ambassadors/payouts/${UID}/process`), "lecture : jamais de clé");
check(
  !isIdempotentRoute("POST", "/api/v1/commerce/commandes/CMD-1/annulation/x"),
  "chemin plus long : pas de correspondance",
);

{
  // Réservation d'un pro : même formulaire renvoyé → même clé (une seule réservation) ; formulaire modifié → autre clé
  const idem = await jiti.import("@/services/api/transport/idempotence.ts");
  const corps = { proId: "p1", date: "2026-12-08", time: "10:30", address: "12 rue Carnot", guestPhone: "761234567" };
  const cle = idem.idempotencyKeyFor("POST", "/api/marketplace/book", corps, "invite");
  check(idem.isIdempotentRoute("POST", "/api/marketplace/book"), "réservation d'un pro : clé");
  check(
    idem.idempotencyKeyFor("POST", "/api/marketplace/book", { ...corps }, "invite") === cle,
    "réservation renvoyée après un délai dépassé : même clé",
  );
  check(
    idem.idempotencyKeyFor("POST", "/api/marketplace/book", { ...corps, time: "11:00" }, "invite") !== cle,
    "autre créneau : autre clé",
  );
  idem.resetIdempotencyKeys();
}

/* ---------------- Stockage ---------------- */
console.log("Stockage");
const { appStorage, setStorageAdapter, memoryStore } = await jiti.import("@/shared/storage/index.ts");
appStorage.local.setJSON("k", { a: 1 });
check(appStorage.local.getJSON("k", null)?.a === 1, "JSON local");
localStorage.setItem("bad", "{");
check(appStorage.local.getJSON("bad", "défaut") === "défaut", "JSON illisible → valeur par défaut");
setStorageAdapter("session", memoryStore());
appStorage.session.set("x", "1");
check(appStorage.session.take("x") === "1" && appStorage.session.get("x") === null, "take : lit puis efface");

/* ---------------- Équipe (droits délégués, affichage seulement) ---------------- */
console.log("Équipe");
const deleg = (status) => ({ id: "d", roleName: "Support client", status, scope: { type: "ALL", label: "Tout" } });
const member = {
  superAdmin: false,
  permissions: [{ resource: "support.tickets", actions: ["lire", "modifier"], scopes: [{ type: "ALL" }] }],
  delegations: [deleg("ACTIVE")],
};
const none = { superAdmin: false, permissions: [], delegations: [] };
check(
  shell.canDo(member, "support.tickets", "modifier") && !shell.canDo(member, "devis.devis", "lire"),
  "canDo : action du rôle seulement",
);
check(shell.canDo({ ...none, superAdmin: true }, "plateforme.securite", "modifier"), "super-administrateur : tout");
check(shell.hasTeamSpace(member) && !shell.hasTeamSpace(none), "espace Équipe proposé avec une délégation ACTIVE");
check(!shell.hasTeamSpace({ ...member, delegations: [deleg("SUSPENDUE")] }), "délégation suspendue : pas d'entrée");
check(
  shell.canOpenAdminTab(member, "support") && !shell.canOpenAdminTab(member, "quotes"),
  "onglet ouvert selon ses ressources",
);
check(
  !shell.canOpenAdminTab(member, "team") && !shell.canOpenAdminTab(member, "security"),
  "équipe et sécurité : super-admin seul",
);
check(
  shell.allowedAdminTabs(member, ["overview", "quotes", "support", "team"]).join() === "support",
  "liste des onglets permis, dans l'ordre",
);
const perm = (resource, actions) => ({ resource, actions, scopes: [{ type: "ALL" }] });
check(
  !shell.canOpenAdminTab({ ...member, permissions: [perm("devis.devis", ["modifier"])] }, "quotes"),
  "onglet sans « lire » : absent du menu",
);
check(
  shell.canOpenAdminTab({ ...member, permissions: [perm("contenu.site", ["modifier"])] }, "settings"),
  "ressource sans lecture au catalogue (contenu du site) : son action ouvre l'onglet",
);
const rights = shell.rightsOf(member, false, {
  read: ["support.tickets", "lire"],
  edit: ["support.tickets", "modifier"],
  quotes: ["devis.devis", "lire"],
  viewAs: "superAdmin",
});
check(rights.read && rights.edit && !rights.quotes && !rights.viewAs, "rightsOf : droits d'un écran en un appel");
check(
  Object.values(shell.rightsOf(none, true, { a: ["devis.devis", "supprimer"], b: "superAdmin" })).every(Boolean),
  "rightsOf : super-administrateur, tout est affiché",
);
const hiddenAction = shell.allowIf(false, { label: "Modifier", onClick: () => undefined });
check(hiddenAction.hidden?.({}) === true, "allowIf : action non permise masquée");
shell.setTeamSpace(true);
check(sessionStorage.getItem("sat-team-space") === "1", "choix de l'espace Équipe mémorisé pour l'onglet");
shell.setTeamSpace(false);
check(sessionStorage.getItem("sat-team-space") === null, "sortie de l'espace Équipe");

/* ---------------- Photo de la carte d'ambassadeur (Cloudinary puis fiche) ---------------- */
console.log("Photo de la carte d'ambassadeur");
const PHOTO_CDN = "https://res.cloudinary.com/sat/image/upload/v1/sen_aura_avatars/fatou.jpg";
const reponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const signature = {
  success: true,
  cloudName: "sat",
  apiKey: "cle",
  timestamp: 1,
  signature: "sig",
  folder: "sen_aura_avatars",
  publicId: "fatou",
  resourceType: "image",
  uploadUrl: "https://api.cloudinary.com/v1_1/sat/image/upload",
  maxBytes: 10485760,
};
const photoNet = { envoyes: [], gardee: null, repond: (url) => url };
const fetchAvant = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
  const url = String(input);
  // Politique de contenu du site (connect-src sans data:) : le navigateur refuse fetch("data:…").
  if (url.startsWith("data:")) throw new TypeError("Failed to fetch");
  if (url.endsWith("/api/v1/techniques/medias/signatures")) return reponse(signature);
  if (url.endsWith("/api/v1/ambassadeurs/moi/photo")) {
    photoNet.gardee = JSON.parse(init.body).photoUrl;
    const photoUrl = photoNet.repond(photoNet.gardee);
    return reponse({
      success: true,
      ambassador: { ambassadorCode: "SAT-AMB-0002", fullName: "Fatou Diallo", photoUrl },
    });
  }
  return reponse({ success: false, error: `inattendu : ${url}` }, 500);
};
globalThis.XMLHttpRequest = class {
  upload = {};
  open(_m, url) {
    this.url = url;
  }
  send(form) {
    const file = form.get("file");
    photoNet.envoyes.push(`${file.type} ${file.size}`);
    this.status = 200;
    this.responseText = JSON.stringify({ secure_url: PHOTO_CDN, public_id: "fatou", format: "jpg", bytes: file.size });
    queueMicrotask(() => this.onload());
  }
};
const { saveAmbassadorPhoto } = await jiti.import("@/features/ambassadors/portal/hooks/saveAmbassadorPhoto.ts");
const recadree = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64")}`;
const enregistree = await saveAmbassadorPhoto(recadree);
check(
  enregistree.ok && enregistree.photoUrl === PHOTO_CDN && photoNet.gardee === PHOTO_CDN,
  `photo recadrée (data URL) envoyée puis enregistrée malgré la CSP${enregistree.ok ? "" : ` (${enregistree.error})`}`,
);
check(photoNet.envoyes.join() === "image/jpeg 4", "Cloudinary reçoit l'image décodée (type et taille)");
photoNet.repond = () => null;
const perdue = await saveAmbassadorPhoto(PHOTO_CDN);
check(!perdue.ok && !!perdue.error, "serveur qui ne garde pas la photo : erreur, pas « enregistrée »");
photoNet.repond = (url) => url;
const retiree = await saveAmbassadorPhoto(null);
check(retiree.ok && retiree.photoUrl === null && photoNet.gardee === null, "retrait : null enregistré");
globalThis.fetch = fetchAvant;

const { testsReseau } = await import("./test-shell-reseau.mjs");
await testsReseau({ jiti, check });

/* ---------------- Accueil mobile : bandeau commande & rôles partenaire ---------------- */
console.log("Accueil mobile et formulaire partenaire");
const { pickBannerOrder } = await jiti.import("@/features/home/components/HomeMobile/orderBanner.ts");
check(pickBannerOrder([], []) === null, "visiteur sans commande : aucun bandeau");
check(
  pickBannerOrder([
    { id: "CMD-1", status: "LIVREE" },
    { id: "CMD-2", status: "ANNULEE" },
  ]) === null,
  "commandes terminées ou annulées : aucun bandeau",
);
const bExp = pickBannerOrder([{ id: "CMD-9", status: "EXPEDIEE" }]);
check(bExp?.id === "CMD-9" && bExp?.statusLabel === "en livraison", "commande expédiée → en livraison");
const bPrep = pickBannerOrder([{ id: "CMD-8", status: "EN_PREPARATION" }]);
check(bPrep?.statusLabel === "en préparation", "commande en préparation → en préparation");
const nowMs = 1_700_000_000_000;
const bGuest = pickBannerOrder([], [{ orderId: "CMD-INV", savedAt: nowMs - 1000 }], nowMs);
check(bGuest?.id === "CMD-INV" && bGuest?.statusLabel === "en cours", "commande sans compte récente affichée");
check(
  pickBannerOrder([], [{ orderId: "CMD-OLD", savedAt: nowMs - 25 * 60 * 60 * 1000 }], nowMs) === null,
  "commande sans compte > 24 h ignorée",
);
const { PARTNER_ROLES } = await jiti.import("@/features/partners/components/useRegisterPartner.ts");
check(!PARTNER_ROLES.some((r) => r.value === "Ambassadeur"), "rôle Ambassadeur retiré du formulaire partenaire");

console.log(failed ? `\n${failed} cas en échec` : "\nLe contrat de la coque et les ports sont respectés");
process.exit(failed ? 1 : 0);
