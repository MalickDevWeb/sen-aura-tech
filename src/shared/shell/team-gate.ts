/**
 * Espace « Équipe » : une action de tableau que le rôle du membre ne permet pas est masquée (droits lus par useCan).
 * Partagé par tous les modules d'administration (admin, reviews, ambassadors…) via le contrat de la coque.
 * Affichage seulement : le serveur refuse de toute façon (403 « Votre rôle ne permet pas cette action. »).
 */
import type { DataTableAction } from "@/shared/ui";

export const allowIf = <T>(allowed: boolean, action: DataTableAction<T>): DataTableAction<T> =>
  allowed ? action : { ...action, hidden: () => true };
