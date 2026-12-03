/** Converts a number into formal French text for invoice display. */
export function numberToFrenchWords(num: number): string {
  if (isNaN(num) || num <= 0) return "zéro franc CFA.";

  const units = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf"];
  const teens = ["dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
  const tens = [
    "",
    "dix",
    "vingt",
    "trente",
    "quarante",
    "cinquante",
    "soixante",
    "soixante-dix",
    "quatre-vingt",
    "quatre-vingt-dix",
  ];

  function convertBelowThousand(n: number): string {
    let result = "";
    const hundreds = Math.floor(n / 100);
    const remainder = n % 100;

    if (hundreds > 0) {
      result += hundreds === 1 ? "cent" : `${units[hundreds]} cent`;
      if (remainder === 0 && hundreds > 1) result += "s";
    }

    if (remainder > 0) {
      if (result) result += " ";
      if (remainder < 10) result += units[remainder];
      else if (remainder < 20) result += teens[remainder - 10];
      else {
        const tensValue = Math.floor(remainder / 10);
        const unit = remainder % 10;
        if (tensValue === 7) result += `soixante-${unit === 1 ? "et-onze" : teens[unit]}`;
        else if (tensValue === 9) result += `quatre-vingt-${teens[unit]}`;
        else if (unit === 1 && tensValue !== 8) result += `${tens[tensValue]}-et-un`;
        else if (unit > 0) result += `${tens[tensValue]}-${units[unit]}`;
        else result += `${tens[tensValue]}${tensValue === 8 ? "s" : ""}`;
      }
    }
    return result;
  }

  let amount = Math.floor(num);
  const parts: string[] = [];
  const millions = Math.floor(amount / 1000000);
  amount %= 1000000;
  if (millions > 0) parts.push(millions === 1 ? "un million" : `${convertBelowThousand(millions)} millions`);

  const thousands = Math.floor(amount / 1000);
  amount %= 1000;
  if (thousands > 0) parts.push(thousands === 1 ? "mille" : `${convertBelowThousand(thousands)} mille`);
  if (amount > 0) parts.push(convertBelowThousand(amount));

  return `${parts.join(" ")} francs CFA.`;
}
