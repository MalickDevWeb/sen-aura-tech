/**
 * Petits utilitaires sans navigateur : lien WhatsApp, date relative sans Intl.RelativeTimeFormat, texte des PDF.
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

console.log(failed ? `\n${failed} cas en échec` : "\nUtilitaires conformes");
process.exit(failed ? 1 : 0);
