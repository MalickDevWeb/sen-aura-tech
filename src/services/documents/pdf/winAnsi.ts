/**
 * Texte sûr pour les polices intégrées de jsPDF (helvetica, times…), qui ne couvrent que le jeu WinAnsi (cp1252).
 * Un seul caractère hors de ce jeu (émoji, ✔, ŋ, espace fine U+202F) brouille TOUTE la ligne dans le PDF.
 * À appliquer au texte saisi par l'utilisateur avant `pdf.text` / `splitTextToSize`.
 */

/** Caractères de cp1252 situés hors de Latin-1 (0x80–0x9F du jeu Windows). */
const CP1252_EXTRA = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");

/** Remplacements lisibles plutôt qu'une simple suppression. */
const REPLACEMENTS: Record<string, string> = {
  " ": " ", // espace fine insécable (montants formatés en fr-FR)
  " ": " ",
  " ": " ",
  "​": "",
  "‐": "-",
  "‑": "-",
  ŋ: "ng",
  Ŋ: "Ng",
  "✔": "•",
  "✓": "•",
  "●": "•",
  "→": "->",
  "≤": "<=",
  "≥": ">=",
};

export function isWinAnsi(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0;
  if (code === 0x09 || code === 0x0a || code === 0x0d) return true;
  if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff)) return true;
  return CP1252_EXTRA.has(ch);
}

/** Garde le texte lisible dans le PDF : remplace ce qui peut l'être, retire le reste (émojis…). */
export function toWinAnsiText(text: string): string {
  let out = "";
  for (const ch of (text || "").normalize("NFC")) {
    if (isWinAnsi(ch)) out += ch;
    else if (ch in REPLACEMENTS) out += REPLACEMENTS[ch];
    else out += [...ch.normalize("NFD")].filter(isWinAnsi).join(""); // lettre accentuée rare → lettre de base
  }
  return out.replace(/ {2,}/g, " ");
}
