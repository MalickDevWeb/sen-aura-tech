/**
 * Notifications et contact — point d'entrée unique pour les écrans.
 *   contact   : liens WhatsApp, ouverture de pages extérieures (seul endroit autorisé, règle R6)
 *   messages  : modèles de textes (compte, paiements, devis, décisions de l'administration)
 *   notifier  : port d'envoi (e-mail, WhatsApp, SMS) et son adaptateur
 */
export * from "./contact";
export * from "./messages/account";
export * from "./messages/payments";
export * from "./messages/academy";
export * from "./messages/decisions";
export * from "./messages/decisions-followup";
export * from "./notifier";
