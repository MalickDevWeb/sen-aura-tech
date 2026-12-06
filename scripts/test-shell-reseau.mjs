/**
 * Tests réseau et stockage de la coque (appelés par test-shell.mjs) : copie sans structuredClone, clé d'idempotence
 * gardée sur 409 et après rechargement, second essai patient du catalogue, parrainage gardé si le serveur est lent,
 * panier gardé puis rétabli au prix et au stock du catalogue, repli en mémoire quand le stockage est interdit.
 */
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export async function testsReseau({ jiti, check }) {
  const fetchAvant = globalThis.fetch;
  const net = { appels: [], repond: () => json({ success: true }) };
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    net.appels.push({ url, method: init.method || "GET", headers: init.headers || {} });
    return net.repond(url, init);
  };
  const vider = () => (net.appels = []);

  console.log("Copie des lectures partagées");
  const { sharedGet } = await jiti.import("@/services/api/transport/single-flight.ts");
  const cloneAvant = globalThis.structuredClone;
  globalThis.structuredClone = undefined;
  const donnees = { products: [{ id: "p1" }] };
  const envoi = async () => ({ ok: true, status: 200, data: donnees, error: null });
  const [a, b] = await Promise.all([
    sharedGet({ method: "GET", path: "/api/x" }, "s", envoi),
    sharedGet({ method: "GET", path: "/api/x" }, "s", envoi),
  ]);
  check(a.data.products[0].id === "p1" && a.data !== b.data, "sans structuredClone : chaque appelant a sa copie");
  globalThis.structuredClone = cloneAvant;

  console.log("Clé d'idempotence");
  const idem = await jiti.import("@/services/api/transport/idempotence.ts");
  const { request } = await jiti.import("@/services/api/transport/index.ts");
  const { sessionScope } = await jiti.import("@/services/api/transport/session-context.ts");
  idem.resetIdempotencyKeys();
  const corps = { customerName: "Awa Ndiaye", phone: "+221 77 000 00 01" };
  const cle = () => net.appels.at(-1).headers["Idempotency-Key"];
  net.repond = () => json({ success: false, error: "Cette opération est déjà en cours de traitement." }, 409);
  await request("POST", "/api/checkout/process", { body: corps });
  const premiere = cle();
  await request("POST", "/api/checkout/process", { body: corps });
  check(!!premiere && cle() === premiere, "409 « déjà en cours » : la même clé repart (pas de seconde commande)");
  const garde = sessionStorage.getItem("sat_cles_idempotence") ?? "";
  check(!garde.includes("Awa") && !garde.includes("221"), "stockage de l'onglet : empreinte seulement, rien en clair");
  check(
    idem.idempotencyKeyFor("POST", "/api/checkout/process", corps, sessionScope()) === premiere,
    "onglet rechargé : la clé est relue dans le stockage",
  );
  net.repond = () => json({ success: false, error: "Stock épuisé." }, 400);
  await request("POST", "/api/checkout/process", { body: corps });
  await request("POST", "/api/checkout/process", { body: corps });
  check(cle() !== premiere, "refus définitif (400) : nouvelle clé au prochain essai");
  check(!idem.shouldForgetKey(429) && idem.shouldForgetKey(422), "429 garde la clé, 422 l'oublie");

  console.log("Second essai patient du catalogue");
  const { shopApi } = await jiti.import("@/services/api/endpoints/shop.ts");
  let essais = 0;
  net.repond = () => (++essais === 1 ? json({ error: "réveil" }, 503) : json({ success: true, products: [] }));
  const catalogue = await shopApi.listProducts();
  check(catalogue.ok && essais === 2, "503 puis réponse : le catalogue arrive au second essai");
  essais = 0;
  net.repond = () => (++essais, json({ success: false, error: "Introuvable." }, 404));
  await shopApi.listProducts();
  check(essais === 1, "404 : pas de second essai");
  essais = 0;
  net.repond = () => (++essais, json({ error: "réveil" }, 503));
  await request("GET", "/api/orders");
  check(essais === 1, "lecture ordinaire : jamais de second essai");

  console.log("Parrainage");
  const ref = await jiti.import("@/services/api/endpoints/referral.ts");
  ref.clearAmbassadorReferrer();
  net.repond = () => {
    throw new TypeError("Failed to fetch");
  };
  await ref.captureReferrerFromUrl("?amb=sat-amb-0042");
  const lent = ref.readAmbassadorReferrer();
  check(lent?.code === "SAT-AMB-0042" && lent.unverified === true, "serveur injoignable : code gardé « non vérifié »");
  const carte = { success: true, ambassador: { matricule: "SAT-AMB-0042", fullName: "Moussa Sarr", active: true } };
  net.repond = () => json(carte);
  await ref.captureReferrerFromUrl("");
  const confirme = ref.readAmbassadorReferrer();
  check(confirme?.name === "Moussa Sarr" && !confirme.unverified, "chargement suivant : code confirmé, avec le nom");
  net.repond = () => json({ success: false, error: "Ambassadeur introuvable." }, 404);
  await ref.captureReferrerFromUrl("?amb=SAT-AMB-9999");
  check(ref.readAmbassadorReferrer()?.code === "SAT-AMB-0042", "code inconnu (404) : effacé, l'ancien parrain revient");
  ref.clearAmbassadorReferrer();

  console.log("Panier gardé");
  const { store } = await jiti.import("@/shared/state/store.ts");
  const { getCart, cartActions } = await jiti.import("@/shared/shell/index.ts");
  const p1 = { id: "p1", name: "Panneau", priceFCFA: 90000, stock: 5 };
  cartActions.add(p1, 2);
  check(JSON.parse(localStorage.getItem("sat_panier")).lines[0].quantity === 2, "ajout : panier gardé (id, quantité)");
  cartActions.clear();
  check(localStorage.getItem("sat_panier") === null, "panier vidé : plus rien de gardé");
  store.savedCart = [
    { productId: "p1", quantity: 4 },
    { productId: "disparu", quantity: 1 },
    { productId: "epuise", quantity: 1 },
  ];
  store.products = [
    { ...p1, priceFCFA: 85000, stock: 3 },
    { id: "epuise", name: "X", priceFCFA: 1, stock: 0 },
  ];
  store.restoreSavedCart();
  const rendu = getCart();
  check(rendu.count === 3 && rendu.totalFCFA === 255000, "rechargement : prix et stock du catalogue, quantité bornée");
  check(rendu.items.length === 1, "produits disparus ou épuisés retirés");
  cartActions.clear();

  console.log("Stockage interdit");
  const { appStorage } = await jiti.import("@/shared/storage/index.ts");
  const localAvant = globalThis.localStorage;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw new Error("SecurityError");
    },
  });
  appStorage.local.set("sat_test", "1");
  check(appStorage.local.get("sat_test") === "1", "stockage interdit : valeur gardée en mémoire de la page");
  appStorage.local.remove("sat_test");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, writable: true, value: localAvant });

  globalThis.fetch = fetchAvant;
}
