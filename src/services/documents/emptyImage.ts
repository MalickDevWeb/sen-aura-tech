/**
 * Image vide (GIF 1×1 transparent, valide) mise à la place d'une image illisible pendant un export PNG / PDF
 * (`imagePlaceholder` de html-to-image) : l'export continue sans elle au lieu d'échouer tout entier.
 */
export const EMPTY_IMAGE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
