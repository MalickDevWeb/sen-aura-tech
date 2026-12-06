/**
 * Montant en toutes lettres pour les factures et devis (« Arrêtée à la somme de … »).
 *
 * Règles du français : « cent » et « vingt » ne prennent un « s » que multipliés ET en fin de nombre, ou devant
 * « million(s) » / « milliard(s) » (des noms) ; jamais devant « mille » (invariable). « de » s'ajoute après un
 * nombre rond de millions ou de milliards (« deux millions de francs CFA »).
 */
const UNITS = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf"];
const TEENS = ["dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const TENS = ["", "dix", "vingt", "trente", "quarante", "cinquante", "soixante", "soixante-dix", "quatre-vingt"];

/** Nombre de 1 à 99. `plural` : « quatre-vingts » permis (fin de nombre ou devant million / milliard). */
function belowHundred(n: number, plural: boolean): string {
  if (n < 10) return UNITS[n];
  if (n < 20) return TEENS[n - 10];
  const ten = Math.floor(n / 10);
  const unit = n % 10;
  if (ten === 7 || ten === 9) {
    const base = ten === 7 ? "soixante" : "quatre-vingt";
    return `${base}-${ten === 7 && unit === 1 ? "et-onze" : TEENS[unit]}`;
  }
  if (unit === 0) return ten === 8 && plural ? "quatre-vingts" : TENS[ten];
  if (unit === 1 && ten !== 8) return `${TENS[ten]}-et-un`;
  return `${TENS[ten]}-${UNITS[unit]}`;
}

/** Nombre de 1 à 999. */
function belowThousand(n: number, plural: boolean): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const words: string[] = [];
  if (hundreds > 0) {
    const cents = hundreds > 1 && rest === 0 && plural ? "cents" : "cent";
    words.push(hundreds === 1 ? "cent" : `${UNITS[hundreds]} ${cents}`);
  }
  if (rest > 0) words.push(belowHundred(rest, plural));
  return words.join(" ");
}

/** Groupe de millions ou de milliards : « un million », « deux cents millions ». */
function bigGroup(n: number, noun: string): string {
  return n === 1 ? `un ${noun}` : `${belowThousand(n, true)} ${noun}s`;
}

/** Montant entier en lettres, suivi de « franc(s) CFA. ». */
export function numberToFrenchWords(num: number): string {
  if (!Number.isFinite(num) || num < 1) return "zéro franc CFA.";
  const amount = Math.floor(num);
  if (amount === 1) return "un franc CFA.";

  const billions = Math.floor(amount / 1_000_000_000);
  const millions = Math.floor((amount % 1_000_000_000) / 1_000_000);
  const thousands = Math.floor((amount % 1_000_000) / 1000);
  const rest = amount % 1000;

  const parts: string[] = [];
  if (billions > 0) parts.push(bigGroup(billions, "milliard"));
  if (millions > 0) parts.push(bigGroup(millions, "million"));
  if (thousands > 0) parts.push(thousands === 1 ? "mille" : `${belowThousand(thousands, false)} mille`);
  if (rest > 0) parts.push(belowThousand(rest, true));

  const roundBig = amount % 1_000_000 === 0;
  return `${parts.join(" ")}${roundBig ? " de" : ""} francs CFA.`;
}
