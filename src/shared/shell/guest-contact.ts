/**
 * Coordonnées saisies par un visiteur sans compte (réservation, commande, devis) : la fenêtre de connexion les
 * reprend et s'ouvre en création de compte, pour qu'il n'ait plus qu'à choisir son code PIN.
 * Gardées le temps de l'onglet (sessionStorage) ; jamais envoyées ailleurs.
 */
export interface GuestContact {
  fullName: string;
  phone: string;
}

const CLE = "sat_contact_invite";

const lire = (): GuestContact | null => {
  try {
    const brut = typeof window === "undefined" ? null : window.sessionStorage.getItem(CLE);
    const valeur = brut ? (JSON.parse(brut) as Partial<GuestContact>) : null;
    return valeur?.phone ? { fullName: valeur.fullName || "", phone: valeur.phone } : null;
  } catch {
    return null;
  }
};

export const guestContact = {
  get: lire,
  save(contact: GuestContact) {
    try {
      window.sessionStorage.setItem(CLE, JSON.stringify(contact));
    } catch {
      /* stockage indisponible (navigation privée) : la fenêtre restera vide */
    }
  },
  clear() {
    try {
      window.sessionStorage.removeItem(CLE);
    } catch {
      /* rien à effacer */
    }
  },
};
