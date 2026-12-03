/**
 * Système unique de fenêtres : Dialog (modale centrée), Drawer (panneau latéral),
 * ConfirmDialog (confirmation d'action). Les contenus métier (connexion, devis,
 * paiement, réservation…) se placent DANS ces conteneurs — on ne recrée pas de
 * mécanisme d'ouverture/fermeture ailleurs.
 */
// Point d'entrée : le code est rangé dans ./Dialog/
export type { DialogProps } from "./Dialog/Dialog";
export type { DrawerProps } from "./Dialog/Drawer";
export type { ConfirmDialogProps } from "./Dialog/ConfirmDialog";
export { Dialog } from "./Dialog/Dialog";
export { Drawer } from "./Dialog/Drawer";
export { ConfirmDialog } from "./Dialog/ConfirmDialog";
