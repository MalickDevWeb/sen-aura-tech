import type { UserRole } from "@/services/api/contracts";

/** Informations déjà saisies ailleurs (devis, connexion) pour ne pas les redemander. */
export interface AuthPrefill {
  /** Arrivée depuis la connexion avec un numéro sans compte : message d\'accueil (pas une erreur). */
  unknownPhone?: boolean;
  fullName?: string;
  phone?: string;
  email?: string;
  /** PIN tapé à la connexion : gardé en mémoire le temps de la fenêtre, jamais stocké */
  pin?: string;
  /** Rôle déjà choisi (« Ouvrir ma boutique » → VENDEUR), modifiable dans le formulaire */
  role?: UserRole;
}

/** « +221 77 171 90 13 » / « 221771719013 » → « 77 171 90 13 » (format du champ téléphone). */
export function toLocalPhone(value?: string): string {
  const digits = String(value || "").replace(/\D/g, "");
  const local = digits.length > 9 ? digits.slice(-9) : digits;
  return local.replace(/^(\d{2})(\d{0,3})(\d{0,2})(\d{0,2}).*$/, (_m, a, b, c, d) =>
    [a, b, c, d].filter(Boolean).join(" "),
  );
}
