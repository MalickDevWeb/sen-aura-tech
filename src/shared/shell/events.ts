/**
 * Événements de l'application, TYPÉS : le seul moyen pour un module de prévenir les autres
 * (« commande passée », « catalogue mis à jour »…) sans les importer.
 * S'appuie sur l'event-bus existant : les anciens abonnés continuent de recevoir les mêmes messages.
 *
 *   emit("ORDER_COMPLETED", { orderId });
 *   useAppEvent("CATALOG_UPDATED", () => reload());   // désabonnement automatique au démontage
 */
import { useEffect, useRef } from "react";
import type { ProductDTO, QuoteRequestDTO, TicketDTO, UserRole } from "@/services/api/contract/types";
import { eventBus } from "@/shared/state/event-bus";
import type { ViewAsState } from "@/shared/state/view-as";

/** Nom de l'événement → contenu transmis. */
export interface AppEventMap {
  USER_LOGGED_IN: { userId: string; restored: boolean };
  USER_LOGGED_OUT: null;
  /** Rôle actif après changement d'espace */
  ROLE_CHANGED: UserRole | string;
  /** Profil actif changé (client, prestataire, vendeur…) */
  PROFILE_SWITCHED: string;
  /** Profil modifié (nom, photo, abonnement…) : les écrans relisent la session */
  SESSION_UPDATED: null;
  VIEW_AS_CHANGED: ViewAsState | null;
  READ_ONLY_BLOCKED: { message: string };
  QUOTE_CREATED: QuoteRequestDTO | unknown;
  PRO_BOOKED: unknown;
  /** Panier modifié (ajout, retrait, vidage) */
  PRODUCT_ADDED_TO_CART: { product?: ProductDTO; quantity?: number; productId?: string; cleared?: boolean };
  ORDER_COMPLETED: { orderId?: string } | unknown;
  COURSE_ENROLLED: string;
  TICKET_CREATED: TicketDTO;
  /** Replier / déplier la barre latérale de l'espace connecté */
  TOGGLE_DASHBOARD_SIDEBAR: unknown;
  /** Ouvrir l'assistant IA (bouton d'une page, de l'en-tête…) */
  AI_ASSISTANT_OPEN: null;
  /** Produits publiés ou modifiés par un vendeur : boutique et tableaux de bord se rechargent */
  CATALOG_UPDATED: { productId?: string } | null;
  /** Recherche de l'en-tête : la page visée (`tab`) reprend le texte tapé dans son propre champ */
  SITE_SEARCH: { tab: string; query: string };
}

export type AppEventName = keyof AppEventMap;

export function emit<K extends AppEventName>(name: K, payload: AppEventMap[K]): void {
  eventBus.publish(name, payload);
}

/** Abonnement hors React ; renvoie la fonction de désabonnement. */
export function on<K extends AppEventName>(name: K, handler: (payload: AppEventMap[K]) => void): () => void {
  return eventBus.subscribe(name, handler as (data: unknown) => void);
}

/** Abonnement à plusieurs événements avec le même traitement. */
export function onAny(names: AppEventName[], handler: () => void): () => void {
  const offs = names.map((n) => eventBus.subscribe(n, () => handler()));
  return () => offs.forEach((off) => off());
}

/**
 * Abonnement dans un composant : toujours la dernière version du traitement, désabonnement au démontage.
 * (pas besoin de mémoriser le traitement avec useCallback)
 */
export function useAppEvent<K extends AppEventName>(name: K, handler: (payload: AppEventMap[K]) => void): void {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => on(name, (p) => ref.current(p)), [name]);
}
