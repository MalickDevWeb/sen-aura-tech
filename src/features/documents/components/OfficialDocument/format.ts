/** Format A4 et mise en forme des montants / dates des documents officiels. */
export const A4_WIDTH = 794;
export const A4_HEIGHT = 1123;

/** Montant au format de la référence : « 200 000 FCFA » (espaces fines insécables). */
export const docFcfa = (n: number) => `${Math.round(Number(n) || 0).toLocaleString("fr-FR")} FCFA`;
/** Nombre seul (colonnes « Valeur (FCFA) ») */
export const docNumber = (n: number) => Math.round(Number(n) || 0).toLocaleString("fr-FR");
export const docDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
