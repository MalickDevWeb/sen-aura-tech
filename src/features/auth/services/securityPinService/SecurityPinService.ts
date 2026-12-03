/** Service PIN : façade statique (API historique des écrans d'authentification), méthodes rangées par sujet. */
import { checkUniqueness, registerAccount } from "./registration";
import { activateProFreeTrial, setProAccountStatus, validateProAccount } from "./proAccounts";
import { adminResetPin, authenticate, checkAccountExists, updatePin } from "./authentication";

export class SecurityPinService {
  /**
   * Vérifie rigoureusement l'unicité du numéro de téléphone et de l'email
   * à travers 3 couches : Cache Local, Base Cloud Firestore et Base Neon PostgreSQL.
   */
  static checkUniqueness = checkUniqueness;

  /** Vérifie si un compte existe pour ce numéro de téléphone */
  static checkAccountExists = checkAccountExists;

  /** Crée un nouveau compte sécurisé avec code PIN secret et vérification stricte d'unicité */
  static registerAccount = registerAccount;

  /** Active l'offre de gratuité de bienvenue pour un prestataire pro */
  static activateProFreeTrial = activateProFreeTrial;

  /**
   * Modifie manuellement le statut d'un compte pro (ACTIVE / PENDING) par l'administrateur
   * et déclenche les notifications WhatsApp et Email de bienvenue / activation.
   */
  static setProAccountStatus = setProAccountStatus;

  /** Valide un compte pro par le SuperAdmin avec envoi de notification WhatsApp et Email */
  static validateProAccount = validateProAccount;

  /** Authentifie un utilisateur avec son numéro et son Code PIN secret */
  static authenticate = authenticate;

  /** Met à jour le code PIN secret d'un utilisateur */
  static updatePin = updatePin;

  /**
   * Réinitialisation Administrative d'un Code PIN (Suite à demande WhatsApp)
   * Génère un nouveau PIN et le réinitialise via le serveur administrateur.
   */
  static adminResetPin = adminResetPin;
}
