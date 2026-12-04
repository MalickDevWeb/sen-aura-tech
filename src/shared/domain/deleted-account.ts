/**
 * Compte anonymisé (événement CompteSupprime du backend) : le nom devient « Compte supprimé », le téléphone et
 * l'e-mail sont effacés. Partout où un écran affiche un client ou un vendeur, il passe par `displayParty`.
 */
export const DELETED_ACCOUNT_NAME = "Compte supprimé";

/** Le nom reçu désigne-t-il un compte anonymisé ? (casse et espaces ignorés) */
export function isDeletedAccountName(name: string | null | undefined): boolean {
  return (name || "").trim().toLowerCase() === DELETED_ACCOUNT_NAME.toLowerCase();
}

export interface PartyDisplay {
  name: string;
  phone?: string;
  email?: string;
  deleted: boolean;
}

/** Nom et coordonnées à afficher : jamais de téléphone ni d'e-mail pour un compte anonymisé. */
export function displayParty(
  party: { name?: string | null; phone?: string | null; email?: string | null },
  fallback = "—",
): PartyDisplay {
  if (isDeletedAccountName(party.name)) return { name: DELETED_ACCOUNT_NAME, deleted: true };
  return {
    name: (party.name || "").trim() || fallback,
    phone: party.phone || undefined,
    email: party.email || undefined,
    deleted: false,
  };
}
