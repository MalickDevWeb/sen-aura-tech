/**
 * Création de compte demandée pour un rôle précis (« Ouvrir ma boutique » → vendeur, « Rejoignez-nous » →
 * prestataire) : la fenêtre de connexion s'ouvre directement en création de compte, ce rôle déjà choisi (il reste
 * modifiable). Gardé en mémoire seulement ; la fenêtre l'efface à sa fermeture.
 *
 *   signupIntent.save("VENDEUR");
 *   openAuth({ toDashboard: true });
 */
import type { UserRole } from "@/services/api/contract/types";

let pending: UserRole | null = null;

export const signupIntent = {
  get: (): UserRole | null => pending,
  save(role: UserRole) {
    pending = role;
  },
  clear() {
    pending = null;
  },
};
