/**
 * Photos Cloudinary allégées, taille des photos réduites avant l'envoi, session expirée (401) signalée une fois.
 * Usage : lancé par `npm run test:shell`.
 */
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const mem = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const events = new EventTarget();
globalThis.window = globalThis;
globalThis.CustomEvent ??= class CustomEvent extends Event {
  constructor(type, init = {}) {
    super(type, init);
    this.detail = init.detail;
  }
};
globalThis.localStorage = mem();
globalThis.sessionStorage = mem();
globalThis.addEventListener = events.addEventListener.bind(events);
globalThis.removeEventListener = events.removeEventListener.bind(events);
globalThis.dispatchEvent = events.dispatchEvent.bind(events);

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const jiti = createJiti(import.meta.url, { alias: { "@/": SRC, "@": SRC } });

let failed = 0;
const check = (cond, label) => {
  console.log(`${cond ? "  ok   " : "  ÉCHEC"} ${label}`);
  if (!cond) failed++;
};

console.log("Photos Cloudinary allégées");
const { cloudinaryImage } = await jiti.import("@/shared/utils/media.ts");
const base = "https://res.cloudinary.com/t7lndpvi/image/upload/";
check(
  cloudinaryImage(`${base}v17965/sen_aura_vendor_products/p1.png`, 640) ===
    `${base}f_auto,q_auto,w_640,c_limit/v17965/sen_aura_vendor_products/p1.png`,
  "photo avec version : f_auto,q_auto,w_640 inséré",
);
check(
  cloudinaryImage(`${base}sen_aura_avatars/a.jpg`, 96) === `${base}f_auto,q_auto,w_96,c_limit/sen_aura_avatars/a.jpg`,
  "photo sans version (dossier sen_aura_…) : transformée",
);
check(
  cloudinaryImage(`${base}w_300,c_fill/v1/x.jpg`, 640) === `${base}w_300,c_fill/v1/x.jpg`,
  "déjà transformée : inchangée",
);
const video = "https://res.cloudinary.com/t7lndpvi/video/upload/v1/x.mp4";
check(cloudinaryImage(video, 640) === video, "vidéo : inchangée");
check(cloudinaryImage(`${base}v1/anim.gif`, 640) === `${base}v1/anim.gif`, "GIF animé : inchangé");
check(cloudinaryImage("/images/local.webp", 640) === "/images/local.webp", "image du site : inchangée");
check(cloudinaryImage("data:image/png;base64,AAAA", 640) === "data:image/png;base64,AAAA", "data: inchangée");
check(cloudinaryImage(null, 640) === "" && cloudinaryImage(undefined, 640) === "", "adresse absente : vide");

console.log("Photos réduites avant l'envoi");
const { fitWithin, shrinkImage } = await jiti.import("@/services/api/media-upload/shrink-image.ts");
const big = fitWithin(4000, 3000);
check(big.width === 2000 && big.height === 1500, "4000×3000 → 2000×1500");
const tall = fitWithin(3024, 4032);
check(tall.height === 2000 && tall.width === 1500, "portrait 3024×4032 → 1500×2000");
const small = fitWithin(800, 600);
check(small.width === 800 && small.height === 600, "800×600 : jamais agrandie");
const pdf = new Blob(["%PDF-1.4"], { type: "application/pdf" });
check((await shrinkImage(pdf)) === pdf, "PDF : rendu tel quel");
const jpeg = new Blob([new Uint8Array(10)], { type: "image/jpeg" });
check((await shrinkImage(jpeg)) === jpeg, "sans navigateur (pas de canvas) : l'original part tel quel");

console.log("Session expirée (401)");
const { request } = await jiti.import("@/services/api/transport/index.ts");
const { setSessionContext, getSessionContext } = await jiti.import("@/services/api/transport/session-context.ts");
globalThis.fetch = async () =>
  new Response(JSON.stringify({ success: false, error: "Session expirée ou absente. Veuillez vous reconnecter." }), {
    status: 401,
    headers: { "content-type": "application/json" },
  });
let expired = 0;
addEventListener("sat:session-expired", () => expired++);
setSessionContext({ accountId: "c1", readOnly: false }, true);
await Promise.all([request("GET", "/api/client/orders"), request("GET", "/api/client/stats")]);
await request("POST", "/api/db/users/sync", { body: {} });
check(expired === 1, "plusieurs 401 en même temps : un seul signal (une seule fenêtre de connexion)");
check(getSessionContext().accountId === null, "le transport repasse en « anonyme »");
setSessionContext({ accountId: "c1", readOnly: false }, true);
await request("GET", "/api/auth/session");
await request("POST", "/api/auth/verify-pin", { body: { phone: "x", pin: "0000" } });
check(expired === 1, "401 d'une route de connexion (PIN faux, pas de session) : aucun signal");
setSessionContext(null);
await request("GET", "/api/client/orders");
check(expired === 1, "visiteur sans session : aucun signal");
setSessionContext({ accountId: "c1", readOnly: false }, true);
await request("GET", "/api/client/orders");
check(expired === 2, "après reconnexion, une nouvelle expiration est de nouveau signalée");

console.log(failed ? `\n${failed} cas en échec` : "\nPhotos et session expirée : tout est conforme");
process.exit(failed ? 1 : 0);
