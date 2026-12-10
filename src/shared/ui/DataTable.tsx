/**
 * Tableau de données unique de l'application (admin, espaces client / pro / vendeur / formateur,
 * programme ambassadeurs). Une seule implémentation — on étend par les props :
 *   - à partir de md : tableau dans une carte (en-tête ink-50, lignes séparées par ink-100) ;
 *   - sous md : cartes empilées (colonne `primary` en titre, colonne `aside` à sa droite,
 *     autres colonnes en libellé / valeur, actions en pied de carte) ;
 *   - options : recherche (`searchText`), pastilles de filtre avec compteurs (`filters`),
 *     barre d'outils, actions par ligne (déclaratives ou rendu libre), pagination (`pageSize`),
 *     ligne mise en avant (`highlight`), chargement, état vide.
 */
// Point d'entrée : le code est rangé dans ./DataTable/
export type {
  DataTableColumn,
  DataTableAction,
  DataTableBulkAction,
  DataTableFilter,
  DataTableEmpty,
  DataTableProps,
} from "./DataTable/types";
export { DataTable } from "./DataTable/DataTable";
export { BulkSelectionBar } from "./DataTable/BulkSelectionBar";
export { runBatchAction } from "./DataTable/bulkHelpers";
export { CellText, CellMuted } from "./DataTable/Cells";
/** Pagination seule : listes paginées par le serveur (DataTable sans `pageSize` + Pager sous le tableau). */
export { Pager } from "./DataTable/Pager";
