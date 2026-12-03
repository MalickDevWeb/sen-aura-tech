/**
 * Données de la session gardées dans le navigateur (copies locales de ce que le serveur a renvoyé),
 * brouillon de devis, actions sur les devis et « Voir comme » (administration).
 * Les modules passent par ce contrat au lieu du store ; à terme, ces copies seront relues par les
 * hooks de données de chaque domaine (services/api).
 */
import { store } from "@/shared/state/store";

/** Copies locales (lecture et écriture en direct sur la session). */
export const sessionData = {
  get courses() {
    return store.courses;
  },
  get enrolledCourseIds() {
    return store.enrolledCourseIds;
  },
  get quotes() {
    return store.quotes;
  },
  set quotes(value) {
    store.quotes = value;
  },
  get bookings() {
    return store.bookings;
  },
  get orders() {
    return store.orders;
  },
  get products() {
    return store.products;
  },
  get providers() {
    return store.providers;
  },
  get tickets() {
    return store.tickets;
  },
};

/** Brouillon de demande de devis (conservé pendant la connexion). */
export const quoteDraft = {
  get: () => store.getQuoteDraft(),
  save: (...args: Parameters<typeof store.saveQuoteDraft>) => store.saveQuoteDraft(...args),
  clear: () => store.clearQuoteDraft(),
};

export const quoteActions = {
  add: (...args: Parameters<typeof store.addQuote>) => store.addQuote(...args),
  publishProposal: (...args: Parameters<typeof store.publishQuoteProposal>) => store.publishQuoteProposal(...args),
  recordClientDecision: (...args: Parameters<typeof store.recordClientQuoteDecision>) =>
    store.recordClientQuoteDecision(...args),
  remove: (...args: Parameters<typeof store.deleteQuote>) => store.deleteQuote(...args),
};

/** « Voir comme » : un administrateur consulte l'espace d'un utilisateur en lecture seule. */
export const viewAsActions = {
  start: (...args: Parameters<typeof store.startViewAs>) => store.startViewAs(...args),
  stop: () => store.stopViewAs(),
  takeAdminReturn: () => store.takeAdminReturn(),
};
