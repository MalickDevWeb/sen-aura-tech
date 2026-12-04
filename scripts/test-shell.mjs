/**
 * Tests du contrat de la coque et des ports (sans navigateur).  Usage : `npm run test:shell`
 * Session, panier, événements typés, registre des modules, paiement et stockage.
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

/* ---------------- Session httpOnly : état relu chez le serveur, aucun jeton ---------------- */
console.log("Session httpOnly et « Voir comme »");
const { authApi } = await jiti.import("@/services/api/endpoints/auth.ts");
const { getSessionContext } = await jiti.import("@/services/api/transport/session-context.ts");
const signIn = await authApi.verifyPin("771000009", "9999");
await store.applyFromAccount(signIn.data.account);
check(signIn.ok && !("token" in signIn.data), "connexion admin : aucun jeton reçu");
check(!("getAuthToken" in store) && !("setAuthToken" in store), "le store n'a plus d'accès à un jeton");
check(getSessionContext().accountId === "usr-test-admin", "transport : compte de la session connu, sans jeton");
const started = await shell.viewAsActions.start("usr-test-vendeur-1", { tab: "users" });
check(
  started.ok && store.viewAs?.targetId === "usr-test-vendeur-1" && store.readOnlySession,
  "Voir comme : état relu par /api/auth/session (consultation, lecture seule)",
);
check(getSessionContext().readOnly === true, "transport : lecture seule connue (bandeau de refus)");
check(!store.adminAside || !("token" in store.adminAside), "Voir comme : aucun jeton admin gardé de côté");
store.isLoggedIn = false; // rechargement de la page : seul le cookie du serveur reste
check(
  (await store.restoreSession()) && store.viewAs?.targetId === "usr-test-vendeur-1",
  "rechargement : consultation reprise",
);
await shell.viewAsActions.stop();
check(
  !store.viewAs && !store.readOnlySession && store.currentUser.id === "usr-test-admin" && store.baseRole() === "ADMIN",
  "Voir comme terminé : session admin relue chez le serveur",
);
check(store.takeAdminReturn()?.tab === "users", "Voir comme terminé : retour à l'onglet admin d'origine");
store.logout();
await new Promise((r) => setTimeout(r, 400)); // déconnexion envoyée sans attente par le store (latence simulée ≤ 300 ms)
check(!(await authApi.restoreSession()).ok && getSessionContext().accountId === null, "déconnexion : plus de session");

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
const { TAB_MODULES } = await jiti.import("@/config/system-config/modules.ts");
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
  typeof moduleRegistry.panelFor("documents.mes-documents") === "function",
  "« Mes documents » prêté par le module documents",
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

console.log(failed ? `\n${failed} cas en échec` : "\nLe contrat de la coque et les ports sont respectés");
process.exit(failed ? 1 : 0);
