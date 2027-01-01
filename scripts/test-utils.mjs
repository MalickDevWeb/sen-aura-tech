/**
 * Petits utilitaires sans navigateur : lien WhatsApp, date relative sans Intl.RelativeTimeFormat, texte des PDF,
 * rechargement sur version périmée, image vide des exports, paiement manuel (capture WhatsApp, date limite).
 * Usage : lancé par `npm run test:shell`.
 */
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const mem = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
globalThis.window = globalThis;
globalThis.localStorage = mem();
globalThis.sessionStorage = mem();

const SRC = fileURLToPath(new URL("../src/", import.meta.url));
const jiti = createJiti(import.meta.url, { alias: { "@/": SRC, "@": SRC } });

let failed = 0;
const check = (cond, label) => {
  console.log(`${cond ? "  ok   " : "  ÉCHEC"} ${label}`);
  if (!cond) failed++;
};

console.log("Lien WhatsApp");
const { normalizeWhatsAppNumber } = await jiti.import("@/services/notifications/contact.ts");
check(normalizeWhatsAppNumber("00221771234567") === "221771234567", "00221… → 221… (préfixe international retiré)");
check(normalizeWhatsAppNumber("+221 77 123 45 67") === "221771234567", "+221 avec espaces");
check(normalizeWhatsAppNumber("77 123 45 67") === "221771234567", "9 chiffres → indicatif ajouté");

console.log("Date relative");
const { timeAgo, formatDate } = await jiti.import("@/shared/utils/format.ts");
const ilYA2h = new Date(Date.now() - 2 * 3600_000);
check(timeAgo(ilYA2h) === "il y a 2 heures", "Intl.RelativeTimeFormat présent : « il y a 2 heures »");
const rtf = Intl.RelativeTimeFormat;
delete Intl.RelativeTimeFormat;
let repli = "";
try {
  repli = timeAgo(ilYA2h);
} catch {
  repli = "EXCEPTION";
}
Intl.RelativeTimeFormat = rtf;
check(repli === formatDate(ilYA2h), `ancien Safari sans Intl.RelativeTimeFormat : date courte (${repli})`);

console.log("Texte des PDF (WinAnsi)");
const { toWinAnsiText, isWinAnsi } = await jiti.import("@/services/documents/pdf/winAnsi.ts");
check(
  toWinAnsiText("N’Diaye — œuvre • 1 500 €") === "N’Diaye — œuvre • 1 500 €",
  "caractères cp1252 gardés tels quels",
);
check(toWinAnsiText("Ndèye 👋 Faye") === "Ndèye Faye", "émoji retiré, sans double espace");
check(toWinAnsiText("Ŋaañ ✔ 1 000 FCFA") === "Ngaañ • 1 000 FCFA", "ŋ, ✔ et espace fine remplacés");
check(toWinAnsiText("Ṣọlá") === "Solá", "lettre accentuée hors cp1252 → lettre de base");
check([..."Garantie • ok"].every(isWinAnsi), "puce • acceptée");

console.log("Rapport PDF d'analyse");
const { createProspectAnalysisPDF } = await jiti.import("@/services/documents/pdf/intelligence-analysis.ts");
const reportInput = {
  prospectName: "Clinique Awa",
  analysis: {
    id: "analysis-12345678",
    summary: "Analyse préliminaire à valider.",
    likelyNeeds: ["Présence numérique"],
    opportunities: ["Site web"],
    risks: ["Informations à confirmer"],
    score: 55,
    humanValidated: false,
    createdAt: "2026-12-31T12:00:00Z",
  },
};
const reportPdf = createProspectAnalysisPDF(reportInput);
const reportBytes = new TextDecoder().decode(reportPdf.output("arraybuffer"));
check(reportBytes.startsWith("%PDF-") && reportPdf.getNumberOfPages() === 1, "rapport concis généré sur une page");
const multiPagePdf = createProspectAnalysisPDF({
  ...reportInput,
  analysis: { ...reportInput.analysis, risks: ["Risque à détailler. ".repeat(1200)] },
});
check(multiPagePdf.getNumberOfPages() > 1, "rapport long réparti sur plusieurs pages");

console.log("Version périmée (clic qui charge un module)");
let rechargements = 0;
globalThis.location = { reload: () => rechargements++ };
const { reloadIfStaleChunk } = await jiti.import("@/shared/components/staleChunk.ts");
check(!reloadIfStaleChunk(new Error("Failed to fetch")) && rechargements === 0, "autre erreur : pas de rechargement");
const perime = Object.assign(new Error("Loading chunk 812 failed."), { name: "ChunkLoadError" });
check(reloadIfStaleChunk(perime) && rechargements === 1, "morceau périmé : la page se recharge");
check(!reloadIfStaleChunk(perime) && rechargements === 1, "pas de deuxième rechargement dans la minute");

console.log("Image vide des exports");
const { EMPTY_IMAGE } = await jiti.import("@/services/documents/emptyImage.ts");
const gif = Buffer.from(EMPTY_IMAGE.split(",")[1], "base64");
check(gif.subarray(0, 6).toString() === "GIF89a" && gif.at(-1) === 0x3b, "GIF 1×1 complet (en-tête et fin)");

console.log("Paiement manuel : capture WhatsApp et date limite");
const { captureMessage, captureLink, paymentDelayHours, orderPaymentDeadline } = await jiti.import(
  "@/shared/components/payment/manualPayment.ts",
);
const commande = { purpose: "ORDER", objectReference: "CMD-2026-0042", amountFCFA: 15000, method: "wave" };
const message = captureMessage(commande);
check(
  /^Bonjour, voici la capture de mon paiement Wave de 15\s000 FCFA pour la commande CMD-2026-0042\.$/.test(message),
  `message prérempli : « ${message} »`,
);
check(
  captureMessage({ ...commande, purpose: "COURSE", objectReference: "INS-7", method: undefined }).includes(
    "mon paiement de 15",
  ) &&
    captureMessage({ ...commande, purpose: "COURSE", objectReference: "INS-7" }).endsWith("pour l'inscription INS-7."),
  "autre objet : « l'inscription », opérateur absent omis",
);
check(
  captureMessage({ ...commande, purpose: "DONATION", objectReference: "DON-1" }).endsWith("pour le don DON-1."),
  "don : message WhatsApp désigne correctement le don",
);
const lien = new URL(captureLink("https://wa.me/221771234567?text=ancien", message));
check(
  lien.hostname === "wa.me" && lien.pathname === "/221771234567" && lien.searchParams.get("text") === message,
  "lien de l'API : même numéro marchand, texte remplacé",
);
check(captureLink("javascript:alert(1)", message).startsWith("https://wa.me/"), "lien douteux : WhatsApp du site");
check(
  [paymentDelayHours(168), paymentDelayHours("24"), paymentDelayHours(0), paymentDelayHours(721)].join() ===
    "168,24,72,72" && [paymentDelayHours(4.5), paymentDelayHours(undefined)].join() === "72,72",
  "délai : même règle que l'API (1 à 720 h, sinon 72)",
);
const limite = orderPaymentDeadline({ purpose: "ORDER", createdAt: "2026-12-06T10:00:42.500Z" }, 48);
check(limite?.toISOString() === "2026-12-08T10:00:00.000Z", "date limite = création + délai, minute inférieure");
check(
  orderPaymentDeadline({ purpose: "COURSE", createdAt: "2026-12-06T10:00:00Z" }, 48) === null &&
    orderPaymentDeadline({ purpose: "ORDER", createdAt: "?" }, 48) === null,
  "pas de date limite hors commande ou sans date",
);

console.log(failed ? `\n${failed} cas en échec` : "\nUtilitaires conformes");
process.exit(failed ? 1 : 0);
